import {
  buildCacheKey,
  escapeHtml,
  generateId,
  highlightMatches,
  isPlainObject,
  makeSuggestionLabel,
  objectsEqual,
  serialize,
  trigger,
} from "./utils";
import { CLASSES, DATA_ATTR_KEY, KEYS, KEY_CODES } from "./constants";

import { ADDRESS_TYPE } from "./types/address";
import { NAME_TYPE } from "./types/name";
import { PARTY_TYPE } from "./types/party";
import { EMAIL_TYPE } from "./types/email";
import { BANK_TYPE } from "./types/bank";
import { FMS_TYPE } from "./types/fms";
import { FIAS_TYPE } from "./types/fias";
import { Outward } from "./types/outward";
import { showPromo } from "./promo";
import type {
  ConstraintOptions,
  FormatResultOptions,
  GeoLocation,
  JqXhr,
  Options,
  Suggestion,
  SuggestionAddress,
  SuggestionData,
  SuggestionMap,
  SuggestionsInput,
  SuggestionsType,
} from "./types";

const types = {
  NAME: NAME_TYPE,
  ADDRESS: ADDRESS_TYPE,
  FIAS: FIAS_TYPE,
  PARTY: PARTY_TYPE,
  EMAIL: EMAIL_TYPE,
  BANK: BANK_TYPE,
  FMS: FMS_TYPE,
};

export const DEFAULT_OPTIONS = {
  $helpers: null,
  autoSelectFirst: false,
  closeDelay: 0,
  containerClass: "suggestions-suggestions",
  count: 5,
  deferRequestBy: 100,
  enrichmentEnabled: true,
  formatResult: null,
  formatSelected: null,
  geoLocation: true as boolean,
  headers: null,
  hint: "Выберите вариант или продолжите ввод",
  initializeInterval: 100,
  language: null,
  minChars: 1,
  mobileWidth: 600,
  noCache: false,
  noSuggestionsHint: null,
  onInvalidateSelection: null,
  onSearchComplete: () => {},
  onSearchError: () => {},
  onSearchStart: () => {},
  onSelect: null,
  onSelectNothing: null,
  onSuggestionsFetch: null,
  paramName: "query",
  params: {},
  preventBadQueries: false,
  requestMode: "suggest",
  scrollOnFocus: false,
  suggest_local: true,
  // основной url, может быть переопределен
  serviceUrl: "https://suggestions.dadata.ru/suggestions/api/4_1/rs",
  tabDisabled: false,
  timeout: 3000,
  triggerSelectOnBlur: true,
  triggerSelectOnEnter: true,
  triggerSelectOnSpace: false,
  // url, который заменяет serviceUrl + method + type
  // то есть, если он задан, то для всех запросов будет использоваться именно он
  url: null,
} satisfies Partial<Options>;

type ResolvedOptions<T extends string> = Options<T> & Required<Pick<Options<T>, keyof typeof DEFAULT_OPTIONS>>;

type SelectionOptions = {
  /** Не скрывать список после выбора */
  continueSelecting?: boolean;
  /** Не добавлять пробел в конец значения */
  noSpace?: boolean;
  dontEnrich?: boolean;
  hasBeenEnriched?: boolean;
  /** В списке есть другие подсказки с таким же значением */
  hasSameValues?: boolean;
};

type ServiceMethod = keyof typeof serviceMethods;

type RequestOptions = {
  /** Не вызывать колбэки `onSearchStart`, `onSearchComplete`, `onSearchError` */
  noCallbacks?: boolean;
  useEnrichmentCache?: boolean;
  method?: ServiceMethod | undefined;
};

type SuggestionRecord = Suggestion<Record<string, unknown>>;

type SuggestionsResponse = { suggestions: SuggestionRecord[] };

type TriggerEvent = "Select" | "SelectNothing" | "InvalidateSelection";

type Bounds = {
  from: string | undefined;
  to: string | undefined;
  /** Все части адреса диапазона, включая части родительских полей */
  all: string[];
  /** Части адреса, которые показывает это поле */
  own: string[];
};

type SuggestionsElement = HTMLElement & { [DATA_ATTR_KEY]?: Suggestions<any> };

const serviceMethods = {
  suggest: { httpMethod: "POST", typeInUrl: true },
  "iplocate/address": { httpMethod: "GET", typeInUrl: false },
  status: { httpMethod: "GET", typeInUrl: true },
  findById: { httpMethod: "POST", typeInUrl: true },
} as const;

export class HttpError extends Error {
  response: Response;
  responseText: string;

  constructor(response: Response, responseText = "") {
    super(`${response.status} ${response.statusText}`.trim());
    this.name = "HttpError";
    this.response = response;
    this.responseText = responseText;
  }
}

const createXhr = (response?: Response, responseText = ""): JqXhr => {
  let responseJSON: unknown;
  try {
    responseJSON = responseText ? JSON.parse(responseText) : undefined;
  } catch {}

  return {
    readyState: response ? 4 : 0,
    status: response?.status ?? 0,
    statusText: response?.statusText ?? "",
    responseText,
    responseJSON,
    getResponseHeader: (name) => response?.headers.get(name) ?? null,
    getAllResponseHeaders: () => (response ? Array.from(response.headers, ([name, value]) => `${name}: ${value}`).join("\r\n") : ""),
  };
};

/**
 * Аргументы `onSearchError` в формате `$.ajax().fail()`: `[jqXHR, textStatus, errorThrown]`
 */
const describeError = (error: unknown, response?: Response): [JqXhr, string, string] => {
  if (error instanceof HttpError) {
    return [createXhr(error.response, error.responseText), "error", error.response.statusText];
  }
  if (error instanceof DOMException && error.name === "TimeoutError") {
    return [createXhr(), "timeout", "timeout"];
  }
  return [createXhr(response), "error", error instanceof Error ? error.message : String(error)];
};

// Programmatic events from code written for suggestions-jquery may set only `which`/`keyCode`
// eslint-disable-next-line unicorn/prefer-keyboard-event-key
const getKey = (e: KeyboardEvent) => e.key || KEY_CODES[e.which || e.keyCode];

/**
 * Element itself or the first element of a jQuery collection
 */
const toElement = (value: unknown): HTMLElement | undefined => {
  if (value instanceof HTMLElement) {
    return value;
  }
  if (typeof value === "object" && value !== null && "length" in value && 0 in value && value[0] instanceof HTMLElement) {
    return value[0];
  }
  return undefined;
};

const announceCount = (count: number) => {
  const mod10 = count % 10;
  const mod100 = count % 100;
  const word =
    mod10 === 1 && mod100 !== 11 ? "вариант" : mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14) ? "варианта" : "вариантов";
  return `Найдено ${count} ${word}`;
};

const CACHE_LIMIT = 100;

/**
 * Кладёт значение в кэш и вытесняет самые старые записи сверх `CACHE_LIMIT`
 */
const setLimited = <V>(cache: Map<string, V>, key: string, value: V) => {
  cache.delete(key);
  cache.set(key, value);
  for (const oldestKey of cache.keys()) {
    if (cache.size <= CACHE_LIMIT) break;
    cache.delete(oldestKey);
  }
};

const isAbortError = (error: unknown) => error instanceof DOMException && error.name === "AbortError";

type FetchResult = { data: unknown; response: Response };
type AbortablePromise<T> = Promise<T> & { abort: () => void };
type MaybePromise<T> = T | Promise<T>;

/**
 * Вызывает `fn` сразу, если значение уже готово: колбэки на данные из кэша срабатывают синхронно, как в suggestions-jquery
 */
const whenReady = <T, R>(value: MaybePromise<T>, fn: (value: T) => R): MaybePromise<R> =>
  value instanceof Promise ? value.then(fn) : fn(value);

/**
 * fetch wrapper this returns a Promise with `abort` method
 */
const fetchJson = (url: string, init: RequestInit, timeout: number): AbortablePromise<FetchResult> => {
  const controller = new AbortController();
  const timer =
    timeout > 0 ? setTimeout(() => controller.abort(new DOMException("Request timed out", "TimeoutError")), timeout) : undefined;

  const promise = fetch(url, { ...init, signal: controller.signal })
    .then(async (response) => {
      const text = await response.text();
      if (!response.ok) {
        throw new HttpError(response, text);
      }
      let data: unknown;
      try {
        data = JSON.parse(text);
      } catch {
        data = text;
      }
      return { data, response };
    })
    .finally(() => clearTimeout(timer));

  return Object.assign(promise, { abort: () => controller.abort() });
};

/**
 * Compares two suggestion objects
 */
const belongsToArea = (suggestion: SuggestionRecord, instance: Suggestions<any>) => {
  const parentData = instance.selection?.data;

  return (
    !!parentData && instance.bounds.all.length > 0 && instance.bounds.all.every((bound) => parentData[bound] === suggestion.data[bound])
  );
};

const requestModes = {
  suggest: {
    method: "suggest",
    userSelect: true,
    updateValue: true,
    enrichmentEnabled: true,
  },
  findById: {
    method: "findById",
    userSelect: false,
    updateValue: false,
    enrichmentEnabled: false,
  },
} as const;

let statusRequests: Record<string, AbortablePromise<FetchResult>> = {};
let locationRequest: AbortablePromise<FetchResult> | null = null;
let detectedLocation: { kladr_id: string } | null = null;

const fiasParamNames = [
  "country_iso_code",
  "region_iso_code",
  "region_fias_id",
  "area_fias_id",
  "city_fias_id",
  "city_district_fias_id",
  "settlement_fias_id",
  "planning_structure_fias_id",
  "street_fias_id",
];

/**
 * Возвращает КЛАДР-код, обрезанный до последнего непустого уровня
 * 50 000 040 000 00 → 50 000 040
 */
const getSignificantKladrId = (kladrId: string) => {
  const significantKladrId = kladrId.slice(0, 2) + kladrId.slice(2).replace(/0+$/, "");
  const length = significantKladrId.length;
  let significantLength = -1;
  if (length <= 2) {
    significantLength = 2;
  } else if (length > 2 && length <= 5) {
    significantLength = 5;
  } else if (length > 5 && length <= 8) {
    significantLength = 8;
  } else if (length > 8 && length <= 11) {
    significantLength = 11;
  } else if (length > 11 && length <= 15) {
    significantLength = 15;
  } else if (length > 15) {
    significantLength = 19;
  }
  return significantKladrId.padEnd(significantLength, "0");
};

/**
 * Пересечение массивов: ([1,2,3,4], [2,4,5,6]) => [2,4]
 * Исходные массивы не меняются.
 */
const intersect = (array1: string[], array2: string[]) => {
  const result: string[] = [];
  if (!Array.isArray(array1) || !Array.isArray(array2)) {
    return result;
  }
  return array1.filter((el) => array2.includes(el));
};

export type RequestSettings = Pick<Options<string>, "token" | "partner" | "url" | "headers"> & { serviceUrl: string; timeout: number };

const sendRequest = (
  settings: RequestSettings,
  method: ServiceMethod,
  urlSuffix: string,
  params?: object,
): AbortablePromise<FetchResult> => {
  const token = typeof settings.token === "string" ? settings.token.trim() : "";
  const partner = typeof settings.partner === "string" ? settings.partner.trim() : "";
  const { httpMethod, typeInUrl } = serviceMethods[method];
  let url = settings.url;

  if (!url) {
    url = settings.serviceUrl;
    if (!url.endsWith("/")) {
      url += "/";
    }
    url += method;
    if (typeInUrl) {
      url += `/${urlSuffix}`;
    }
  }

  const headers: Record<string, string> = httpMethod === "POST" ? { "Content-Type": "application/json" } : {};
  Object.assign(headers, typeof settings.headers === "function" ? settings.headers() : settings.headers);
  if (token) {
    headers.Authorization = `Token ${token}`;
  }
  if (partner) {
    headers["X-Partner"] = partner;
  }
  headers["X-Version"] = __VERSION__;

  return fetchJson(
    url,
    {
      method: httpMethod,
      headers,
      body: params ? serialize(params) : null,
      // server sets Access-Control-Allow-Origin: *
      // which requires no credentials
      credentials: "omit",
    },
    settings.timeout,
  );
};

/**
 * Определяет местоположение пользователя по IP
 * @returns подсказка с адресом или `null`, если определить не удалось
 */
export const getLocation = async (settings: Partial<RequestSettings> = {}) => {
  const { data } = await sendRequest({ ...DEFAULT_OPTIONS, ...settings }, "iplocate/address", "");
  const location = isPlainObject(data) && isPlainObject(data.location) ? data.location : null;

  return location as Suggestion<SuggestionAddress> | null;
};

/**
 * Части адреса типа `type` в диапазоне `bounds` (например, `city-street`)
 */
const getBoundsRange = (type: SuggestionsType<any>, bounds = ""): Bounds => {
  const newBounds = bounds.trim().split("-");
  let boundFrom: string | undefined = newBounds[0];
  let boundTo: string | undefined = newBounds.at(-1);
  const boundsOwn: string[] = [];
  let boundIsOwn;
  const boundsAll: string[] = [];

  const boundsAvailable: string[] = type.dataComponents ? type.dataComponents.filter((item) => item.forBounds).map((item) => item.id) : [];

  if (!boundFrom || !boundsAvailable.includes(boundFrom)) {
    boundFrom = undefined;
  }

  if (!boundTo || !boundsAvailable.includes(boundTo)) {
    boundTo = undefined;
  }

  if (boundFrom || boundTo) {
    boundIsOwn = !boundFrom;
    for (const bound of boundsAvailable) {
      if (bound === boundFrom) boundIsOwn = true;
      boundsAll.push(bound);
      if (boundIsOwn) boundsOwn.push(bound);
      if (bound === boundTo) break;
    }
  }

  return { from: boundFrom, to: boundTo, all: boundsAll, own: boundsOwn };
};

const copyDataComponents = <D extends Record<string, unknown>>(type: SuggestionsType<any>, data: D, components: string[]) => {
  const result: Record<string, unknown> = {};
  const dataComponentsById = type.dataComponentsById;

  if (dataComponentsById) {
    for (const component of components) {
      for (const field of dataComponentsById[component]?.fields ?? []) {
        if (data[field] != null) {
          result[field] = data[field];
        }
      }
    }
  }

  return result as Partial<D>;
};

/**
 * Значение, составленное только из частей `ownBounds`
 */
const composeBoundedValue = (
  type: SuggestionsType<any> & Required<Pick<SuggestionsType<any>, "composeValue">>,
  data: Record<string, unknown>,
  ownBounds: string[],
) => {
  // если поле показывает только район города, то для корректного формирования нужен city_district_fias_id
  const components = ownBounds.length === 1 && ownBounds[0] === "city_district" ? [...ownBounds, "city_district_fias_id"] : ownBounds;

  return type.composeValue(copyDataComponents(type, data, components));
};

/**
 * Значение адреса в пределах `bounds`, как его показывает поле с такой же опцией `bounds`
 */
export const getBoundedValue = ({
  suggestion,
  bounds,
  type = "ADDRESS",
}: {
  suggestion: Suggestion<SuggestionAddress>;
  bounds: string;
  type?: "ADDRESS" | "FIAS";
}) => {
  const suggestionsType = types[type];
  const { own } = getBoundsRange(suggestionsType, bounds);

  return composeBoundedValue(suggestionsType, suggestion.data, own);
};

class ConstraintLocation {
  instance: Suggestions<any>;
  fields: GeoLocation;
  specificity: number;
  significantKladr?: string;

  constructor(data: unknown, instance: Suggestions<any>) {
    const fiasFields: GeoLocation = {};
    this.instance = instance;
    this.fields = {};
    this.specificity = -1;

    if (isPlainObject(data) && instance.type.dataComponents) {
      for (const [i, component] of instance.type.dataComponents.entries()) {
        const fieldName = component.id;
        if (!component.forLocations || !data[fieldName]) {
          continue;
        }

        this.fields[fieldName] = data[fieldName] as string;
        this.specificity = i;
      }
    }

    const fieldNames = Object.keys(this.fields);
    const fiasFieldNames = intersect(fieldNames, fiasParamNames);
    if (fiasFieldNames.length > 0) {
      for (const fieldName of fiasFieldNames) {
        fiasFields[fieldName] = this.fields[fieldName]!;
      }
      this.fields = fiasFields;
      this.specificity = this.getFiasSpecificity(fiasFieldNames);
    } else if (this.fields.kladr_id) {
      this.fields = { kladr_id: this.fields.kladr_id };
      this.significantKladr = getSignificantKladrId(String(this.fields.kladr_id));
      this.specificity = this.getKladrSpecificity(this.significantKladr);
    }
  }

  getLabel() {
    return (
      this.instance.type.composeValue?.(this.fields, {
        saveCityDistrict: true,
      }) ?? ""
    );
  }

  getFields() {
    return this.fields;
  }

  isValid() {
    return Object.keys(this.fields).length > 0;
  }

  /**
   * Возвращает specificity для КЛАДР
   * Описание ниже, в getFiasSpecificity
   */
  getKladrSpecificity(kladrId: string) {
    let specificity = -1;
    const kladrLength = kladrId.length;
    for (const [i, component] of (this.instance.type.dataComponents ?? []).entries()) {
      if ("kladrFormat" in component && kladrLength === component.kladrFormat.digits) {
        specificity = i;
      }
    }
    return specificity;
  }

  /**
   * Возвращает особую величину specificity для ФИАС
   * Specificity это индекс для массива this.instance.type.dataComponents
   * до которого (включительно) обрежется этот массив при формировании строки адреса.
   * Этот параметр нужен для случаев, когда в настройках плагина restrict_value = true
   * Например, установлено ограничение (locations) по region_fias_id (Краснодарский край)
   * В выпадашке нажимаем на "г. Сочи"
   * Если restrict_value отключен, то выведется значение "Краснодарский край, г Сочи"
   * Если включен, то просто "г Сочи"
   */
  getFiasSpecificity(fiasFieldNames: string[]) {
    let specificity = -1;
    for (const [i, component] of (this.instance.type.dataComponents ?? []).entries()) {
      if ("fiasType" in component && fiasFieldNames.includes(component.fiasType) && specificity < i) {
        specificity = i;
      }
    }
    return specificity;
  }

  containsData(data: Record<string, unknown>) {
    if (this.fields.kladr_id) {
      return this.significantKladr !== undefined && typeof data.kladr_id === "string" && data.kladr_id.startsWith(this.significantKladr);
    }
    let result = true;
    for (const [fieldName, value] of Object.entries(this.fields)) {
      const dataValue = data[fieldName];
      result = typeof dataValue === "string" && dataValue.toLowerCase() === String(value).toLowerCase();
      if (!result) break;
    }
    return result;
  }
}

class Constraint {
  id: string;
  deletable: boolean;
  instance: Suggestions<any>;
  locations: ConstraintLocation[];
  label: string | undefined;

  constructor(data: ConstraintOptions, instance: Suggestions<any>) {
    this.id = generateId("c");
    this.deletable = !!data.deletable;
    this.instance = instance;
    const locationsData = data && (data.locations || data.restrictions);
    const locationsArray = Array.isArray(locationsData) ? locationsData : [locationsData];
    this.locations = locationsArray.map((data) => new ConstraintLocation(data, instance));
    this.locations = this.locations.filter((location) => location.isValid());
    this.label = data.label;
    if (this.label == null && instance.type.composeValue) {
      this.label = this.locations.map((location) => location.getLabel()).join(", ");
    }
  }

  isValid() {
    return this.locations.length > 0;
  }

  getFields() {
    return this.locations.map((location) => location.getFields());
  }
}

class Suggestions<T extends string = keyof SuggestionMap> {
  static ConstraintLocation = ConstraintLocation;
  static version = __VERSION__;
  /** Значения опций по умолчанию; изменения применяются к экземплярам, созданным позже */
  static defaultOptions: Partial<Options<string>> = DEFAULT_OPTIONS;

  static resetLocation() {
    locationRequest = null;
    detectedLocation = null;
  }

  static resetTokens() {
    for (const request of Object.values(statusRequests)) {
      request.abort();
    }
    statusRequests = {};
  }

  public element: SuggestionsInput;
  public suggestions: SuggestionRecord[];
  /** @internal */
  public badQueries: string[];
  public selectedIndex: number;
  public currentValue: string;
  /** @internal */
  public cachedResponse: Map<string, { suggestions: SuggestionRecord[] }>;
  /** @internal */
  public enrichmentCache: Map<string, SuggestionRecord>;
  /** @internal */
  public abortController: AbortController;
  /** @internal */
  public parentAbortController: AbortController | null;
  /** @internal */
  public fetchPhase: MaybePromise<SuggestionRecord[] | undefined>;
  /** @internal */
  public onChangeTimeout: ReturnType<typeof setTimeout> | null;
  /** @internal */
  public closeTimeout: ReturnType<typeof setTimeout> | null;
  /** @internal */
  public triggering: Record<string, boolean>;
  public wrapper!: HTMLElement;
  public options: ResolvedOptions<T>;
  public classes: typeof CLASSES;
  public selection: SuggestionRecord | null;
  public type!: SuggestionsType<any>;
  public status: Record<string, unknown>;
  /** @internal */
  public currentRequest: AbortablePromise<FetchResult> | null;
  public geoLocation: GeoLocation | GeoLocation[] | null;
  /** @internal */
  public geoLocationRequest: Promise<GeoLocation | GeoLocation[]> | undefined;
  public bounds: Bounds;
  public constraints: Record<string, Constraint> | HTMLElement;
  public container!: HTMLElement;
  /** @internal */
  public liveRegion!: HTMLElement;
  /** @internal */
  public cancelFocus: boolean;
  public visible: boolean;
  /** @internal */
  public dropdownDisabled: boolean;
  /** @internal */
  public disabled: boolean;
  public isMobile: boolean;
  /** @internal */
  public helpersAbortController: AbortController | null;
  /** @internal */
  public initialized: boolean;
  /** @internal */
  public initializerAbortController: AbortController | null;
  /** @internal */
  public requestMode!: (typeof requestModes)[keyof typeof requestModes];

  constructor(el: SuggestionsInput, options: Options<T>) {
    // Shared variables:
    this.element = el;
    this.suggestions = [];
    this.badQueries = [];
    this.selectedIndex = -1;
    this.currentValue = this.element.value;
    this.cachedResponse = new Map();
    this.enrichmentCache = new Map();
    this.abortController = new AbortController();
    this.parentAbortController = null;
    this.fetchPhase = new Promise(() => {});
    this.onChangeTimeout = null;
    this.closeTimeout = null;
    this.triggering = {};
    this.options = { ...DEFAULT_OPTIONS, ...options };
    this.classes = CLASSES;
    this.selection = null;
    this.status = {};
    this.currentRequest = null;
    this.geoLocation = null;
    this.geoLocationRequest = undefined;
    this.cancelFocus = false;
    this.visible = false;
    this.dropdownDisabled = false;
    this.disabled = false;
    this.isMobile = false;
    this.helpersAbortController = null;
    this.bounds = { from: undefined, to: undefined, all: [], own: [] };
    this.constraints = {};
    this.initialized = false;
    this.initializerAbortController = null;

    // if it stops working, see https://stackoverflow.com/q/15738259
    // chrome is constantly changing this logic
    this.element.setAttribute("autocomplete", "new-password");
    this.element.setAttribute("autocorrect", "off");
    this.element.setAttribute("autocapitalize", "off");
    this.element.setAttribute("spellcheck", "false");
    this.element.classList.add("suggestions-input");
    this.element.style.boxSizing = "border-box";

    (this.element as SuggestionsElement)[DATA_ATTR_KEY] = this;
    this.setOptions();

    if (this.element.getClientRects().length > 0) {
      this.initialize();
    } else {
      this.deferInitialization();
    }
  }

  /** @internal */
  initialize() {
    this.initialized = true;
    this.createWrapper();
    this.bindElementEvents();
    this.createContainer();
    // parent could be created later than this hidden element
    if (this.getParentElement()) {
      this.setupConstraints();
    }
    this.applyOptions();
    this.showContainer();
    this.setupAccessibility();
  }

  /**
   * Initializes hidden element on first interaction or when it becomes visible
   * @internal
   */
  deferInitialization() {
    this.initializerAbortController = new AbortController();
    const { signal } = this.initializerAbortController;
    const onReady = () => {
      this.cancelDeferredInitialization();
      this.initialize();
    };
    const observer = new ResizeObserver(() => {
      if (this.element.getClientRects().length > 0) {
        onReady();
      }
    });

    for (const eventName of ["mouseover", "keydown"]) {
      this.element.addEventListener(eventName, onReady, { signal });
    }
    this.element.addEventListener(
      "focus",
      () => {
        onReady();
        // listeners added while the event is being dispatched are not called for it
        this.onElementFocus();
      },
      { signal },
    );
    signal.addEventListener("abort", () => observer.disconnect());
    observer.observe(this.element);
  }

  /** @internal */
  cancelDeferredInitialization() {
    this.initializerAbortController?.abort();
    this.initializerAbortController = null;
  }

  isInitialized() {
    return this.initialized;
  }

  dispose() {
    this.cancelDeferredInitialization();
    delete (this.element as SuggestionsElement)[DATA_ATTR_KEY];
    this.element.classList.remove("suggestions-input");
    if (this.initialized) {
      this.unbindElementEvents();
      this.removeContainer();
      this.unbindFromParent();
      this.unbindHelpers();
      this.removeAccessibility();
      this.removeWrapper();
    }
    trigger(this.element, "suggestions-dispose");
  }

  /** @internal */
  createWrapper() {
    const template = document.createElement("template");
    template.innerHTML = '<div class="suggestions-wrapper"/>';

    this.wrapper = template.content.firstChild as HTMLElement;
    this.element.parentNode?.insertBefore(this.wrapper, this.element.nextSibling);

    this.wrapper.addEventListener("mousedown", (e) => e.preventDefault());
  }

  /** @internal */
  removeWrapper() {
    if (this.wrapper) {
      this.wrapper.remove();
    }
  }

  // Configuration methods

  setOptions(suppliedOptions?: Partial<Options<T>>) {
    if (suppliedOptions) {
      Object.assign(this.options, suppliedOptions);
    }

    const typeName = this.options.type.toUpperCase();
    this.type = Object.hasOwn(types, typeName) ? types[typeName as keyof typeof types] : Outward(this.options.type);

    // Check mandatory options
    this.requestMode = requestModes[this.options.requestMode];
    if (!this.requestMode) {
      this.disable();
      throw new Error(
        `\`requestMode\` option is incorrect! Must be one of: ${Object.keys(requestModes)
          .map((name) => `"${name}"`)
          .join(", ")}`,
      );
    }

    this.setupConstraints();
    this.setBoundsOptions();
    if (this.initialized) {
      this.applyOptions();
    }
  }

  /**
   * Applies options that send requests or need the dropdown
   * @internal
   */
  applyOptions() {
    this.checkStatus();
    this.checkLocation();
    this.inferIsMobile();
    this.bindHelpers();
  }

  /**
   * Keeps focus in the input when `$helpers` elements are clicked, so that suggestions stay visible
   * @internal
   */
  bindHelpers() {
    this.unbindHelpers();
    const helpers = this.options.$helpers;
    if (!helpers) {
      return;
    }

    this.helpersAbortController = new AbortController();
    const { signal } = this.helpersAbortController;
    const elements: ArrayLike<Element> =
      typeof helpers === "string" ? document.querySelectorAll(helpers) : helpers instanceof Element ? [helpers] : helpers;
    for (const element of Array.prototype.slice.call(elements) as Element[]) {
      element.addEventListener("mousedown", (e) => e.preventDefault(), { signal });
    }
  }

  /** @internal */
  unbindHelpers() {
    this.helpersAbortController?.abort();
    this.helpersAbortController = null;
  }

  /** @internal */
  inferIsMobile() {
    this.isMobile = innerWidth <= this.options.mobileWidth;
    this.container.classList.toggle(this.classes.mobile, this.isMobile);
  }

  /** @internal */
  scrollToTop() {
    const scrollTarget = this.options.scrollOnFocus === true ? this.element : toElement(this.options.scrollOnFocus);

    if (scrollTarget) {
      scrollTarget.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }

  // Common public methods

  clearCache() {
    this.cachedResponse = new Map();
    this.enrichmentCache = new Map();
    this.badQueries = [];
  }

  getSelection() {
    return this.selection as Suggestion<SuggestionData<T>> | null;
  }

  getSelectedIndex() {
    return this.selectedIndex;
  }

  getOptions() {
    return this.options;
  }

  getInput() {
    return this.element;
  }

  getCurrentValue() {
    return this.currentValue;
  }

  disable() {
    this.disabled = true;
    this.abortRequest();
    if (this.visible) {
      this.hide();
    }
  }

  enable() {
    this.disabled = false;
  }

  isUnavailable() {
    return this.disabled || !this.initialized;
  }

  clear() {
    const currentSelection = this.selection;

    this.clearCache();
    this.currentValue = "";
    this.selection = null;
    this.hide();
    this.suggestions = [];
    this.element.value = "";
    trigger(this.element, "suggestions-clear");
    this.trigger("InvalidateSelection", currentSelection);
  }

  update() {
    const query = this.element.value;

    this.currentValue = query;
    if (this.isUnavailable()) {
      return;
    }

    if (this.isQueryRequestable(query)) {
      this.updateSuggestions(query);
    } else {
      this.hide();
    }
  }

  setSuggestion(suggestion: SuggestionRecord) {
    if (!isPlainObject(suggestion) || !isPlainObject(suggestion.data)) {
      return;
    }

    suggestion = structuredClone(suggestion);

    if (!this.initialized) {
      this.cancelDeferredInitialization();
      this.initialize();
    }

    if (this.bounds.own.length > 0) {
      this.checkValueBounds(suggestion);
      const data = this.copyDataComponents(suggestion.data, this.bounds.all);
      if (typeof suggestion.data.kladr_id === "string") {
        data.kladr_id = this.getBoundedKladrId(suggestion.data.kladr_id, this.bounds.all);
      }
      suggestion.data = data;
    }

    this.selection = suggestion;

    // `this.suggestions` required by `this.getSuggestionValue` and must be set before
    this.suggestions = [suggestion];
    const value = this.getSuggestionValue(suggestion) || "";
    this.currentValue = value;
    this.element.value = value;
    this.abortRequest();
    trigger(this.element, "suggestions-set");
  }

  /**
   * Fetch full object for current INPUT's value
   * if no suitable object found, clean input element
   */
  fixData() {
    const fullQuery = this.extendedCurrentValue();
    const currentValue = this.element.value;
    let request: MaybePromise<SuggestionRecord[] | undefined> = [];
    if (this.isQueryRequestable(fullQuery)) {
      this.currentValue = fullQuery;
      request = this.fetchSuggestions(fullQuery, {
        count: 1,
        from_bound: null,
        to_bound: null,
      });
    }

    void whenReady(request, (suggestions) => {
      const suggestion = suggestions?.[0];
      if (suggestion) {
        this.selectSuggestion(suggestion, 0, currentValue, {
          hasBeenEnriched: true,
        });
        if (!this.currentValue) {
          this.element.value = currentValue;
        }
        trigger(this.element, "suggestions-fixdata", [suggestion]);
      } else {
        this.selection = null;
        trigger(this.element, "suggestions-fixdata");
      }
    });
  }

  // Querying related methods

  /**
   * Looks up parent instances
   * @returns current value prepended by parents' values
   * @internal
   */
  extendedCurrentValue(): string {
    const parentInstance = this.getParentInstance();
    const parentValue = parentInstance ? parentInstance.extendedCurrentValue() : "";
    const currentValue = this.element.value.trim();

    return [parentValue, currentValue].filter((e) => !!e).join(" ");
  }

  /** @internal */
  request(method: ServiceMethod, params?: object): AbortablePromise<FetchResult> {
    return sendRequest(this.options, method, this.type.urlSuffix, params);
  }

  /** @internal */
  isQueryRequestable(query: string) {
    let result = query.length >= this.options.minChars;

    if (result && this.type.isQueryRequestable) {
      result = this.type.isQueryRequestable.call(this, query);
    }

    return result;
  }

  /** @internal */
  constructRequestParams(query: string, customParams?: Record<string, unknown>) {
    const options = this.options;
    const params = typeof options.params === "function" ? options.params.call(this.element, query) : { ...options.params };

    Object.assign(params, this.constructLocationParams(), this.constructConstraintsParams(), this.constructBoundsParams());
    params[options.paramName] = query;
    if (Number.isFinite(options.count) && options.count > 0) {
      params.count = options.count;
    }
    if (options.language) {
      params.language = options.language;
    }

    return Object.assign(params, customParams);
  }

  updateSuggestions(query: string) {
    const fetchPhase = whenReady(this.fetchSuggestions(query), (suggestions) => {
      if (suggestions) {
        this.assignSuggestions(suggestions);
      }
      return suggestions;
    });
    this.fetchPhase = fetchPhase;

    // once fetched, keep plain value so that later selection happens synchronously
    if (fetchPhase instanceof Promise) {
      fetchPhase
        .then((suggestions) => {
          if (this.fetchPhase === fetchPhase) {
            this.fetchPhase = suggestions;
          }
        })
        .catch((error: unknown) => {
          if (this.fetchPhase === fetchPhase) {
            this.fetchPhase = undefined;
          }
          reportError(error);
        });
    }
  }

  /**
   * Get suggestions from cache or from server
   * @return suggestions or `undefined` if nothing was fetched
   */
  async getSuggestions(query: string, customParams?: Record<string, unknown>, requestOptions?: RequestOptions) {
    return this.fetchSuggestions(query, customParams, requestOptions);
  }

  /**
   * Same as `getSuggestions`, but returns cached suggestions synchronously
   * @internal
   */
  fetchSuggestions(
    query: string,
    customParams?: Record<string, unknown>,
    requestOptions?: RequestOptions,
  ): MaybePromise<SuggestionRecord[] | undefined> {
    const options = this.options;
    const noCallbacks = requestOptions && requestOptions.noCallbacks;
    const method = (requestOptions && requestOptions.method) || this.requestMode.method;
    const params = this.constructRequestParams(query, customParams);
    const cacheKey = buildCacheKey(params);

    const cached = this.cachedResponse.get(cacheKey);
    if (cached && Array.isArray(cached.suggestions)) {
      return cached.suggestions;
    }
    if (this.isBadQuery(query)) {
      return;
    }
    if (!noCallbacks && options.onSearchStart.call(this.element, params) === false) {
      return;
    }

    return this.doGetSuggestions(params, method).then(
      (result) => this.handleResponse(result.data, query, cacheKey, requestOptions),
      (error: unknown): undefined => {
        if (!noCallbacks && !isAbortError(error)) {
          options.onSearchError.call(this.element, query, ...describeError(error), error);
        }
      },
    );
  }

  /** @internal */
  handleResponse(response: unknown, query: string, cacheKey: string, requestOptions?: RequestOptions): SuggestionRecord[] | undefined {
    const options = this.options;
    const noCallbacks = requestOptions && requestOptions.noCallbacks;
    const useEnrichmentCache = requestOptions && requestOptions.useEnrichmentCache;
    const isValidResponse = this.processResponse(response);
    let suggestions;
    // if response is correct and current value has not been changed
    if (isValidResponse && query === this.currentValue) {
      // Cache results if cache is not disabled:
      if (!options.noCache) {
        if (useEnrichmentCache) {
          if (response.suggestions[0]) {
            setLimited(this.enrichmentCache, query, response.suggestions[0]);
          }
        } else {
          this.enrichResponse(response, query);
          setLimited(this.cachedResponse, cacheKey, response);
          if (options.preventBadQueries && response.suggestions.length === 0) {
            this.badQueries = [...this.badQueries.slice(1 - CACHE_LIMIT), query];
          }
        }
      }

      suggestions = response.suggestions;
    }
    if (!noCallbacks) {
      options.onSearchComplete.call(
        this.element,
        query,
        isValidResponse ? (response.suggestions as Suggestion<SuggestionData<T>>[]) : undefined,
      );
    }
    return suggestions;
  }

  /** @internal */
  doGetSuggestions(params: object, method: ServiceMethod): AbortablePromise<FetchResult> {
    const request = this.request(method, params);

    this.abortRequest();
    this.currentRequest = request;

    const onComplete = () => {
      if (this.currentRequest === request) {
        this.currentRequest = null;
      }
    };
    request.then(onComplete).catch(onComplete);

    return request;
  }

  /** @internal */
  isBadQuery(q: string) {
    if (!this.options.preventBadQueries) {
      return false;
    }

    for (const query of this.badQueries) {
      if (q.startsWith(query)) {
        return true;
      }
    }
    return false;
  }

  /** @internal */
  abortRequest() {
    if (this.currentRequest) {
      this.currentRequest.abort();
    }
  }

  /**
   * Checks response format and data
   * @internal
   */
  processResponse(response: unknown): response is SuggestionsResponse {
    if (!isPlainObject(response) || !Array.isArray(response.suggestions)) {
      return false;
    }

    this.verifySuggestionsFormat(response.suggestions);
    this.setUnrestrictedValues(response.suggestions);

    if (typeof this.options.onSuggestionsFetch === "function") {
      const suggestions = this.options.onSuggestionsFetch.call(this.element, response.suggestions);
      if (Array.isArray(suggestions)) {
        response.suggestions = suggestions;
      }
    }

    return true;
  }

  /** @internal */
  verifySuggestionsFormat(suggestions: unknown[]): asserts suggestions is SuggestionRecord[] {
    if (typeof suggestions[0] === "string") {
      for (let i = 0; i < suggestions.length; i++) {
        suggestions[i] = { value: suggestions[i], data: null };
      }
    }
  }

  /**
   * Gets string to set as input value
   * @internal
   */
  getSuggestionValue(suggestion: SuggestionRecord, selectionOptions?: SelectionOptions) {
    const formatSelected = this.options.formatSelected || this.type.formatSelected;
    const hasSameValues = selectionOptions && selectionOptions.hasSameValues;
    const hasBeenEnriched = selectionOptions && selectionOptions.hasBeenEnriched;
    let formattedValue;
    let typeFormattedValue = null;

    if (typeof formatSelected === "function") {
      formattedValue = formatSelected.call(this, suggestion);
    }

    if (typeof formattedValue !== "string") {
      formattedValue = suggestion.value;

      if (this.type.getSuggestionValue) {
        typeFormattedValue = this.type.getSuggestionValue(this, {
          suggestion,
          hasSameValues,
          hasBeenEnriched,
        });

        if (typeFormattedValue !== null) {
          formattedValue = typeFormattedValue;
        }
      }
    }

    return formattedValue;
  }

  /** @internal */
  hasSameValues(suggestion: SuggestionRecord) {
    for (const anotherSuggestion of this.suggestions) {
      if (anotherSuggestion.value === suggestion.value && anotherSuggestion !== suggestion) {
        return true;
      }
    }
    return false;
  }

  /** @internal */
  assignSuggestions(suggestions: SuggestionRecord[]) {
    this.suggestions = suggestions;
    this.suggest();
    this.selectFoundSuggestion();
  }

  /** @internal */
  shouldRestrictValues() {
    // treat suggestions value as restricted only if there is one constraint
    // and restrict_value is true
    return this.options.restrict_value && this.constraints && Object.keys(this.constraints).length === 1;
  }

  /**
   * Fills suggestion.unrestricted_value property
   * @internal
   */
  setUnrestrictedValues(suggestions: SuggestionRecord[]) {
    const shouldRestrict = this.shouldRestrictValues();
    const label = this.getFirstConstraintLabel();

    for (const suggestion of suggestions) {
      if (!suggestion.unrestricted_value) {
        suggestion.unrestricted_value = shouldRestrict ? `${label}, ${suggestion.value}` : suggestion.value;
      }
    }
  }

  /** @internal */
  areSuggestionsSame(a: SuggestionRecord | null, b: SuggestionRecord | null) {
    return a && b && a.value === b.value && objectsEqual(a.data, b.data);
  }

  /** @internal */
  getNoSuggestionsHint() {
    if (this.options.noSuggestionsHint === false) {
      return false;
    }
    return this.options.noSuggestionsHint || this.type.noSuggestionsHint;
  }

  /** @internal */
  enrichSuggestion(suggestion: SuggestionRecord, selectionOptions?: SelectionOptions): MaybePromise<[SuggestionRecord, boolean]> {
    if (
      !this.options.enrichmentEnabled ||
      !this.type.enrichmentEnabled ||
      !this.requestMode.enrichmentEnabled ||
      !this.type.getEnrichmentQuery ||
      (selectionOptions && selectionOptions.dontEnrich)
    ) {
      return [suggestion, false];
    }

    // if current suggestion is already enriched, use it
    if (suggestion.data && suggestion.data.qc != null) {
      return [suggestion, false];
    }

    this.disableDropdown();

    const query = this.type.getEnrichmentQuery(suggestion);
    const customParams = this.type.enrichmentParams;
    const requestOptions = {
      noCallbacks: true,
      useEnrichmentCache: true,
      method: this.type.enrichmentMethod,
    };

    // Set `currentValue` to make `processResponse` to consider enrichment response valid
    this.currentValue = query;

    const toResult = (suggestions: SuggestionRecord[] | undefined): [SuggestionRecord, boolean] => {
      const enrichedSuggestion = suggestions?.[0];
      return enrichedSuggestion ? [enrichedSuggestion, true] : [suggestion, false];
    };

    let suggestions;
    try {
      suggestions = this.fetchSuggestions(query, customParams, requestOptions);
    } catch (error) {
      this.enableDropdown();
      throw error;
    }

    if (suggestions instanceof Promise) {
      return suggestions.finally(() => this.enableDropdown()).then(toResult);
    }
    this.enableDropdown();
    return toResult(suggestions);
  }

  /**
   * Injects enriched suggestion into response
   * @internal
   */
  enrichResponse(response: SuggestionsResponse, query: string) {
    const enrichedSuggestion = this.enrichmentCache.get(query);

    if (enrichedSuggestion) {
      for (const [i, suggestion] of response.suggestions.entries()) {
        if (suggestion.value === query) {
          response.suggestions[i] = enrichedSuggestion;
        }
      }
    }
  }

  /** @internal */
  checkStatus() {
    const token = (this.options.token && this.options.token.trim()) || "";
    const requestKey = this.options.type + token;
    let request = statusRequests[requestKey];

    if (!request) {
      request = statusRequests[requestKey] = this.request("status");
    }

    const triggerError = (error: unknown, response?: Response) => {
      // If unauthorized
      if (typeof this.options.onSearchError === "function") {
        this.options.onSearchError.call(this.element, null, ...describeError(error, response), error);
      }
    };

    request
      .then(({ data: status, response }) => {
        if (!isPlainObject(status) || !status.search) {
          triggerError(new Error("Service Unavailable"), response);
          return;
        }
        Object.assign(this.status, status, { plan: response.headers.get("X-Plan") });
      })
      .catch((error: unknown) => triggerError(error));
  }

  /** @internal */
  checkLocation() {
    const providedLocation = this.options.geoLocation;

    this.geoLocation = null;
    this.geoLocationRequest = undefined;
    if (!this.type.geoEnabled || !providedLocation) {
      return;
    }

    if (typeof providedLocation === "object") {
      this.geoLocation = providedLocation;
      this.geoLocationRequest = Promise.resolve(providedLocation);
    } else {
      this.geoLocation = detectedLocation;
      if (!locationRequest) {
        locationRequest = this.request("iplocate/address");
      }

      const geoLocationRequest = locationRequest.then(({ data: resp }) => {
        const locationData = isPlainObject(resp) && isPlainObject(resp.location) ? resp.location.data : undefined;
        if (!isPlainObject(locationData) || typeof locationData.kladr_id !== "string") {
          throw new Error("Location is not detected");
        }

        detectedLocation = {
          kladr_id: locationData.kladr_id,
        };
        // options could be changed while the location was being detected
        if (this.geoLocationRequest === geoLocationRequest) {
          this.geoLocation = detectedLocation;
        }
        return detectedLocation;
      });
      geoLocationRequest.catch(() => {});
      this.geoLocationRequest = geoLocationRequest;
    }
  }

  /**
   * Промис с местоположением, которое передаётся в запросы; `undefined`, если геолокация выключена
   */
  async getGeoLocation() {
    return this.geoLocationRequest;
  }

  /** @internal */
  constructLocationParams() {
    const params: { locations_boost?: GeoLocation[] } = {};

    if (this.geoLocation) {
      const locationData = this.geoLocation;
      params.locations_boost = Array.isArray(locationData) ? locationData : [locationData];
    }

    return params;
  }

  /** @internal */
  setBoundsOptions() {
    Object.assign(this.bounds, getBoundsRange(this.type, this.options.bounds ?? ""));
  }

  /** @internal */
  constructBoundsParams() {
    const params: { from_bound?: { value: string }; to_bound?: { value: string } } = {};

    if (this.bounds.from) {
      params.from_bound = { value: this.bounds.from };
    }
    if (this.bounds.to) {
      params.to_bound = { value: this.bounds.to };
    }

    return params;
  }

  /**
   * Подстраивает suggestion.value под this.bounds.own
   * Ничего не возвращает, меняет в самом suggestion
   * @internal
   */
  checkValueBounds(suggestion: SuggestionRecord) {
    const { composeValue } = this.type;
    if (this.bounds.own.length === 0 || !composeValue) {
      return;
    }

    suggestion.value = composeBoundedValue({ ...this.type, composeValue }, suggestion.data, this.bounds.own);
  }

  /** @internal */
  copyDataComponents<D extends Record<string, unknown>>(data: D, components: string[]) {
    return copyDataComponents(this.type, data, components);
  }

  /** @internal */
  getBoundedKladrId(kladrId: string, boundsRange: string[]) {
    const boundTo = boundsRange.at(-1);
    const component = this.type.dataComponents?.find((item) => item.id === boundTo);
    const kladrFormat: { digits: number; zeros?: number } | undefined =
      component && "kladrFormat" in component ? component.kladrFormat : undefined;

    if (!kladrFormat) {
      return kladrId;
    }
    return kladrId.slice(0, Math.max(0, kladrFormat.digits)) + "0".repeat(kladrFormat.zeros || 0);
  }

  /** @internal */
  bindElementEvents() {
    const { signal } = this.abortController;
    const element: HTMLElement = this.element;
    element.addEventListener("keydown", (e) => this.onElementKeyDown(e), { signal });
    element.addEventListener("keyup", (e) => this.onElementKeyUp(e), { signal });
    element.addEventListener("input", (e) => this.onElementKeyUp(e), { signal });
    element.addEventListener("blur", () => this.onElementBlur(), { signal });
    element.addEventListener("focus", () => this.onElementFocus(), { signal });
    addEventListener("resize", () => this.inferIsMobile(), { signal });
  }

  /** @internal */
  unbindElementEvents() {
    this.abortController.abort();
  }

  /** @internal */
  onElementBlur() {
    // dropdown is disabled while selected suggestion is being enriched,
    // selecting again would abort the enrichment
    if (this.options.triggerSelectOnBlur && !this.dropdownDisabled && !this.isUnavailable()) {
      // For NAMEs selecting keeps suggestions list visible, so hide it
      const selecting = this.selectCurrentValueWhenReady({ noSpace: true });
      if (selecting instanceof Promise) {
        void selecting.finally(() => this.hide());
      } else {
        this.hide();
      }
    } else {
      this.hide();
    }
  }

  /** @internal */
  onElementFocus() {
    if (!this.cancelFocus) {
      // defer methods to allow browser update input's style before
      setTimeout(() => {
        this.completeOnFocus();
      }, 0);
    }
    this.cancelFocus = false;
  }

  /** @internal */
  onElementKeyDown(e: KeyboardEvent) {
    if (this.isUnavailable()) {
      return;
    }

    const key = getKey(e);

    if (!this.visible) {
      switch (key) {
        // If suggestions are hidden and user presses arrow down, display suggestions
        case KEYS.DOWN: {
          this.suggest();
          break;
        }
        // if no suggestions available and user pressed Enter
        case KEYS.ENTER: {
          if (this.options.triggerSelectOnEnter) {
            this.triggerOnSelectNothing();
          }
          break;
        }
      }
      return;
    }

    switch (key) {
      case KEYS.ESC: {
        this.element.value = this.currentValue;
        this.hide();
        this.abortRequest();
        break;
      }

      case KEYS.TAB: {
        if (!this.options.tabDisabled) {
          return;
        }
        break;
      }

      case KEYS.ENTER: {
        if (this.options.triggerSelectOnEnter) {
          void this.selectCurrentValueWhenReady();
        }
        break;
      }

      case KEYS.SPACE: {
        if (this.options.triggerSelectOnSpace && this.isCursorAtEnd()) {
          e.preventDefault();
          void whenReady(this.selectCurrentValueWhenReady({ continueSelecting: true, dontEnrich: true }), (index) => {
            // If all data fetched but nothing selected
            if (index !== -1) {
              return;
            }

            this.currentValue += " ";
            this.element.value = this.currentValue;
            this.proceedChangedValue();
          });
        }
        return;
      }
      case KEYS.UP: {
        this.moveUp();
        break;
      }
      case KEYS.DOWN: {
        this.moveDown();
        break;
      }
      default: {
        return;
      }
    }

    // Cancel event if function did not return:
    e.stopImmediatePropagation();
    e.preventDefault();
  }

  /** @internal */
  onElementKeyUp(e: KeyboardEvent | InputEvent) {
    if (this.isUnavailable()) {
      return;
    }

    switch ("key" in e ? getKey(e) : undefined) {
      case KEYS.UP:
      case KEYS.DOWN:
      case KEYS.ENTER: {
        return;
      }
    }

    // Cancel pending change
    if (this.onChangeTimeout) clearTimeout(this.onChangeTimeout);
    this.onChangeTimeout = null;

    if (this.currentValue !== this.element.value) {
      this.proceedChangedValue();
    }
  }

  /** @internal */
  proceedChangedValue() {
    // Cancel fetching, because it became obsolete
    this.abortRequest();

    if (this.options.deferRequestBy > 0) {
      // Defer lookup in case when value changes very quickly:
      this.onChangeTimeout = setTimeout(() => {
        this.onChangeTimeout = null;
        this.onValueChange();
      }, this.options.deferRequestBy);
    } else {
      this.onValueChange();
    }
  }

  /** @internal */
  onValueChange() {
    if (this.selection) {
      const currentSelection = this.selection;
      this.selection = null;
      this.trigger("InvalidateSelection", currentSelection);
    }

    this.selectedIndex = -1;

    this.update();
  }

  /** @internal */
  completeOnFocus() {
    const root = this.element.getRootNode() as Document | ShadowRoot;
    if (this.isUnavailable() || root.activeElement !== this.element) {
      return;
    }

    this.update();
    if (!this.isMobile) {
      return;
    }

    this.setCursorAtEnd();
    this.scrollToTop();
  }

  /** @internal */
  isCursorAtEnd() {
    const valLength = this.element.value.length;

    // `selectionStart` and `selectionEnd` are not supported by some input types
    try {
      const selectionStart = this.element.selectionStart;
      if (typeof selectionStart === "number") {
        return selectionStart === valLength;
      }
    } catch {}

    return true;
  }

  /** @internal */
  setCursorAtEnd() {
    const element = this.element;

    // `selectionStart` and `selectionEnd` are not supported by some input types
    try {
      element.selectionEnd = element.selectionStart = element.value.length;
      element.scrollLeft = element.scrollWidth;
    } catch {
      // eslint-disable-next-line no-self-assign
      element.value = element.value;
    }
  }

  /**
   * Selects current or first matched suggestion, but firstly waits for data ready
   * @returns index of selected suggestion or -1 if nothing matched
   */
  async selectCurrentValue(selectionOptions?: SelectionOptions) {
    return this.selectCurrentValueWhenReady(selectionOptions);
  }

  /**
   * Same as `selectCurrentValue`, but selects synchronously when data is ready
   * @internal
   */
  selectCurrentValueWhenReady(selectionOptions?: SelectionOptions): MaybePromise<number> {
    // force onValueChange to be executed if it has been deferred
    if (this.onChangeTimeout) {
      clearTimeout(this.onChangeTimeout);
      this.onChangeTimeout = null;
      this.onValueChange();
    }

    return whenReady(this.fetchPhase, (suggestions) => {
      // When suggestion has already been selected and not modified
      if (!suggestions || (this.selection && !this.visible)) {
        return -1;
      }

      const index = this.findSuggestionIndex();
      void this.selectWhenReady(index, selectionOptions);
      return index;
    });
  }

  /**
   * Selects first when user interaction is not supposed
   * @internal
   */
  selectFoundSuggestion() {
    if (!this.requestMode.userSelect) {
      void this.selectWhenReady(0, {});
    }
  }

  /**
   * Selects current or first matched suggestion
   * @returns index of found suggestion
   * @internal
   */
  findSuggestionIndex() {
    let index = this.selectedIndex;

    if (index === -1) {
      // matchers always operate with trimmed strings
      const value = this.element.value.trim();
      if (value) {
        this.type.matchers.some((matcher) => {
          index = matcher(value, this.suggestions);
          return index !== -1;
        });
      }
    }

    return index;
  }

  /**
   * Selects a suggestion at specified index
   * @param index index of suggestion to select. Can be -1
   */
  async select(index: number, selectionOptions?: SelectionOptions) {
    return this.selectWhenReady(index, selectionOptions);
  }

  /**
   * Same as `select`, but selects synchronously when no enrichment request is needed
   * @internal
   */
  selectWhenReady(index: number, selectionOptions?: SelectionOptions): MaybePromise<void> {
    // Prevent recursive execution
    if (this.triggering.Select) return;

    const suggestion = this.suggestions[index];
    const continueSelecting = selectionOptions && selectionOptions.continueSelecting;

    // if no suggestion to select
    if (!suggestion) {
      if (!continueSelecting && !this.selection) {
        this.triggerOnSelectNothing();
      }
      this.onSelectComplete(continueSelecting);
      return;
    }

    const currentValue = this.currentValue;
    const hasSameValues = this.hasSameValues(suggestion);

    return whenReady(this.enrichSuggestion(suggestion, selectionOptions), ([enrichedSuggestion, hasBeenEnriched]) => {
      this.selectSuggestion(enrichedSuggestion, index, currentValue, { hasBeenEnriched, hasSameValues, ...selectionOptions });
    });
  }

  /**
   * Formats and selects final (enriched) suggestion
   * @internal
   */
  selectSuggestion(suggestion: SuggestionRecord, index: number, lastValue: string, selectionOptions: SelectionOptions) {
    // Prevent recursive execution
    if (this.triggering.Select) return;

    let continueSelecting = selectionOptions.continueSelecting;
    const assumeDataComplete = !this.type.isDataComplete || this.type.isDataComplete.call(this, suggestion);
    const currentSelection = this.selection;

    if (assumeDataComplete) {
      continueSelecting = false;
    }

    // `suggestions` cat be empty, e.g. during `fixData`
    if (selectionOptions.hasBeenEnriched && this.suggestions[index]) {
      this.suggestions[index].data = suggestion.data;
    }

    if (this.requestMode.updateValue) {
      this.checkValueBounds(suggestion);
      this.currentValue = this.getSuggestionValue(suggestion, selectionOptions);

      if (this.currentValue && !selectionOptions.noSpace && !assumeDataComplete) {
        this.currentValue += " ";
      }
      this.element.value = this.currentValue;
    }

    if (this.currentValue) {
      this.selection = suggestion;
      if (!this.areSuggestionsSame(suggestion, currentSelection)) {
        this.trigger("Select", suggestion, this.currentValue !== lastValue);
      }
      if (this.requestMode.userSelect) {
        this.onSelectComplete(continueSelecting);
      }
    } else {
      this.selection = null;
      this.triggerOnSelectNothing();
    }

    this.shareWithParent(suggestion);
  }

  /** @internal */
  onSelectComplete(continueSelecting?: boolean) {
    if (continueSelecting) {
      this.selectedIndex = -1;
      this.updateSuggestions(this.currentValue);
    } else {
      this.hide();
    }
  }

  /** @internal */
  triggerOnSelectNothing() {
    if (!this.triggering.SelectNothing) {
      this.trigger("SelectNothing", this.currentValue);
    }
  }

  /** @internal */
  trigger(event: TriggerEvent, ...args: unknown[]) {
    const callback = this.options[`on${event}`] as ((...callbackArgs: unknown[]) => void) | null | undefined;

    this.triggering[event] = true;
    if (typeof callback === "function") {
      callback.apply(this.element, args);
    }

    trigger(this.element, `suggestions-${event.toLowerCase()}`, args);
    this.triggering[event] = false;
  }

  /**
   * Combobox pattern of WAI-ARIA: input controls the listbox, active option is referenced by `aria-activedescendant`
   * @internal
   */
  setupAccessibility() {
    this.container.id = generateId("suggestions-listbox-");
    this.container.setAttribute("role", "listbox");
    this.element.setAttribute("role", "combobox");
    this.element.setAttribute("aria-autocomplete", "list");
    this.element.setAttribute("aria-expanded", "false");
    this.element.setAttribute("aria-controls", this.container.id);

    this.liveRegion = document.createElement("div");
    this.liveRegion.className = this.classes.live;
    this.liveRegion.setAttribute("role", "status");
    this.wrapper.append(this.liveRegion);
  }

  /** @internal */
  removeAccessibility() {
    for (const name of ["role", "aria-autocomplete", "aria-expanded", "aria-controls", "aria-activedescendant"]) {
      this.element.removeAttribute(name);
    }
  }

  /** @internal */
  updateActiveOption() {
    this.element.removeAttribute("aria-activedescendant");

    for (const [i, item] of this.getSuggestionsItems().entries()) {
      const isActive = i === this.selectedIndex;
      item.setAttribute("aria-selected", String(isActive));
      if (isActive && this.visible) {
        this.element.setAttribute("aria-activedescendant", item.id);
      }
    }
  }

  /** @internal */
  createContainer() {
    const container = document.createElement("div");
    container.className = this.options.containerClass;
    container.style.display = "none";

    this.container = container;

    // keep focus in the input when the container is floating outside of the wrapper
    container.addEventListener("mousedown", (e) => e.preventDefault());
    container.addEventListener("click", (e) => {
      const target = e.target as HTMLElement;
      if (target.closest(".suggestions-suggestion")) {
        this.onSuggestionClick(e);
      }
    });
  }

  /** @internal */
  showContainer() {
    const parent = this.options.floating ? document.body : this.wrapper;
    if (this.container && parent) {
      parent.append(this.container);
    }
  }

  /** @internal */
  removeContainer() {
    if (this.options.floating && this.container) {
      this.container.remove();
    }
  }

  /**
   * Listen for click event on suggestions list:
   * @internal
   */
  onSuggestionClick(e: MouseEvent) {
    if (this.dropdownDisabled) {
      return;
    }

    let el = e.target as HTMLElement | null;
    let index: string | undefined;

    this.cancelFocus = true;
    this.element.focus();

    // eslint-disable-next-line no-cond-assign
    while (el && !(index = el.dataset.index)) {
      el = el.closest(`.${this.classes.suggestion}`);
    }

    if (index && !Number.isNaN(+index)) {
      void this.selectWhenReady(+index, {});
    }
  }

  // Dropdown UI methods

  /** @internal */
  getSuggestionsItems() {
    if (!this.container) return [];
    return [...this.container.querySelectorAll(`.${this.classes.suggestion}`)] as HTMLElement[];
  }

  /** @internal */
  toggleDropdownEnabling(enable: boolean) {
    this.dropdownDisabled = !enable;
    this.container?.toggleAttribute("disabled", !enable);
  }

  /** @internal */
  disableDropdown() {
    this.toggleDropdownEnabling(false);
  }

  /** @internal */
  enableDropdown() {
    this.toggleDropdownEnabling(true);
  }

  /**
   * Shows if there are any suggestions besides currently selected
   * @internal
   */
  hasSuggestionsToChoose() {
    return (
      this.suggestions.length > 1 ||
      (this.suggestions.length === 1 && (!this.selection || this.suggestions[0]!.value.trim() !== this.selection.value.trim()))
    );
  }

  /** @internal */
  suggest() {
    if (!this.requestMode.userSelect) {
      return;
    }

    const options = this.options;
    const html = [];

    // если нечего показывать, то сообщаем об этом
    if (this.hasSuggestionsToChoose()) {
      // Build hint html
      if (options.hint && this.suggestions.length > 0) {
        html.push(`<div class="${this.classes.hint}" aria-hidden="true">${options.hint}</div>`);
      }
      this.selectedIndex = -1;
      // Build suggestions inner HTML:
      for (const [i, suggestion] of this.suggestions.entries()) {
        if (suggestion === this.selection) {
          this.selectedIndex = i;
        }
        this.buildSuggestionHtml(suggestion, i, html);
      }
    } else if (this.suggestions.length > 0) {
      this.hide();
      return;
    } else {
      const noSuggestionsHint = this.getNoSuggestionsHint();
      if (noSuggestionsHint) {
        html.push(`<div class="${this.classes.hint}" aria-hidden="true">${noSuggestionsHint}</div>`);
      } else {
        this.hide();
        return;
      }
    }

    html.push(`<div class="${this.classes.promo}" aria-hidden="true"></div>`);
    this.container.innerHTML = html.join("");
    showPromo(this.container.querySelector(`.${this.classes.promo}`), this.status.plan);

    // Select first value by default:
    if (options.autoSelectFirst && this.selectedIndex === -1) {
      this.selectedIndex = 0;
    }
    if (this.selectedIndex !== -1) {
      const items = this.getSuggestionsItems();
      const selectedItem = items[this.selectedIndex];
      if (selectedItem) {
        selectedItem.classList.add(this.classes.selected);
      }
    }

    if (typeof options.beforeRender === "function") {
      options.beforeRender.call(this.element, this.getRenderContainer());
    }

    if (this.closeTimeout) {
      clearTimeout(this.closeTimeout);
      this.closeTimeout = null;
    }
    this.container.style.display = "";
    this.container.classList.add(this.classes.active);
    this.visible = true;
    this.element.setAttribute("aria-expanded", "true");
    this.updateActiveOption();
    this.liveRegion.textContent =
      this.suggestions.length > 0
        ? announceCount(this.suggestions.length)
        : (this.container.querySelector(`.${this.classes.hint}`)?.textContent ?? "");
  }

  /**
   * Container passed to `beforeRender`; the jQuery adapter wraps it into a jQuery object
   * @internal
   */
  getRenderContainer(): HTMLElement {
    return this.container;
  }

  /** @internal */
  buildSuggestionHtml(suggestion: SuggestionRecord, ordinal: number, html: string[]) {
    html.push(
      `<div class="${this.classes.suggestion}" data-index="${ordinal}" role="option" id="${this.container.id}-${ordinal}" aria-selected="false">`,
    );

    const formatResult = this.options.formatResult ?? this.type.formatResult;
    const formatOptions = { unformattableTokens: this.type.unformattableTokens };
    const { beforeFormat } = this.options;
    const shown = beforeFormat
      ? (beforeFormat.call(this.element, structuredClone(suggestion), this.currentValue) as SuggestionRecord)
      : suggestion;
    html.push(
      formatResult
        ? formatResult.call(this, shown.value, this.currentValue, shown, formatOptions)
        : this.formatResult(shown.value, this.currentValue, shown, formatOptions),
    );

    const labels = makeSuggestionLabel(this.suggestions, suggestion, this.type.fieldNames);
    if (labels) {
      html.push(`<span class="${this.classes.subtext_label}">${labels}</span>`);
    }

    html.push("</div>");
  }

  wrapFormattedValue(value: string, suggestion: SuggestionRecord) {
    const state = suggestion.data?.state;
    const status = isPlainObject(state) && typeof state.status === "string" ? state.status : undefined;

    return `<span class="${this.classes.value}"${status ? ` data-suggestion-status="${escapeHtml(status)}"` : ""}>${value}</span>`;
  }

  formatResult(value: string, currentValue: string, suggestion: SuggestionRecord, options: FormatResultOptions) {
    value = highlightMatches(value, currentValue, options);

    return this.wrapFormattedValue(value, suggestion);
  }

  hide() {
    this.visible = false;
    this.selectedIndex = -1;
    if (!this.container) {
      return;
    }

    this.element.setAttribute("aria-expanded", "false");
    this.element.removeAttribute("aria-activedescendant");
    this.liveRegion.textContent = "";

    const container = this.container;
    const clear = () => {
      this.closeTimeout = null;
      container.style.display = "none";
      container.replaceChildren();
    };

    container.classList.remove(this.classes.active);
    if (this.closeTimeout) clearTimeout(this.closeTimeout);
    if (this.options.closeDelay > 0) {
      this.closeTimeout = setTimeout(clear, this.options.closeDelay);
    } else {
      clear();
    }
  }

  /** @internal */
  activate(index: number) {
    const selected = this.classes.selected;

    if (!this.dropdownDisabled) {
      const children = this.getSuggestionsItems();

      for (const child of children) {
        child.classList.remove(selected);
      }

      this.selectedIndex = index;

      this.updateActiveOption();

      if (this.selectedIndex !== -1 && children.length > this.selectedIndex) {
        const activeItem = children[this.selectedIndex];
        if (activeItem) {
          activeItem.classList.add(selected);
          return activeItem;
        }
      }
    }

    return null;
  }

  /** @internal */
  deactivate(restoreValue: boolean) {
    if (this.dropdownDisabled) {
      return;
    }

    this.selectedIndex = -1;
    for (const item of this.getSuggestionsItems()) {
      item.classList.remove(this.classes.selected);
    }
    this.updateActiveOption();
    if (restoreValue) {
      this.element.value = this.currentValue;
    }
  }

  /** @internal */
  moveUp() {
    if (this.dropdownDisabled) {
      return;
    }
    if (this.selectedIndex === -1) {
      if (this.suggestions.length > 0) {
        this.adjustScroll(this.suggestions.length - 1);
      }
      return;
    }

    if (this.selectedIndex === 0) {
      this.deactivate(true);
      return;
    }

    this.adjustScroll(this.selectedIndex - 1);
  }

  /** @internal */
  moveDown() {
    if (this.dropdownDisabled) {
      return;
    }
    if (this.selectedIndex === this.suggestions.length - 1) {
      this.deactivate(true);
      return;
    }

    this.adjustScroll(this.selectedIndex + 1);
  }

  /** @internal */
  adjustScroll(index: number) {
    const activeItem = this.activate(index);

    if (!activeItem || !this.container) {
      return;
    }

    const scrollTop = this.container.scrollTop;
    const itemTop = activeItem.offsetTop - this.container.offsetTop;

    if (itemTop < scrollTop) {
      this.container.scrollTop = itemTop;
    } else {
      const itemBottom = itemTop + activeItem.offsetHeight;
      const containerHeight = this.container.clientHeight;
      if (itemBottom > scrollTop + containerHeight) {
        this.container.scrollTop = itemBottom - containerHeight;
      }
    }

    this.element.value = this.suggestions[index]!.value;
  }

  /**
   * Element or selector passed as `constraints` refers to the parent suggestions
   * @internal
   */
  getParentElement(): SuggestionsElement | null {
    const { constraints } = this.options;
    if (typeof constraints === "string") {
      return document.querySelector<SuggestionsElement>(constraints);
    }
    return toElement(constraints) ?? null;
  }

  /** @internal */
  setupConstraints() {
    const constraints = this.options.constraints;

    if (!constraints) {
      this.unbindFromParent();
      this.constraints = {};
      return;
    }

    // Constraints can be: element, selector, jQuery collection or constraint object(s)
    const parentEl = this.getParentElement();
    if (typeof constraints === "string" || parentEl) {
      // Constraint is an element or selector - find parent suggestions instance
      if (parentEl && parentEl !== this.element) {
        const parentInstance = parentEl[DATA_ATTR_KEY];
        if (parentInstance) {
          this.unbindFromParent();
          this.constraints = parentEl;
          this.bindToParent();
        }
      }
    } else {
      // Constraint is an object or array of objects
      this.unbindFromParent();
      this.constraints = {};
      for (const constraint of Array.isArray(constraints) ? constraints : [constraints as ConstraintOptions]) {
        this.addConstraint(constraint);
      }
    }
  }

  removeConstraint(id: string) {
    if (!(this.constraints instanceof HTMLElement)) {
      delete this.constraints[id];
    }
  }

  addConstraint(data: ConstraintOptions) {
    const constraint = new Constraint(data, this);

    if (constraint.isValid() && !(this.constraints instanceof HTMLElement)) {
      this.constraints[constraint.id] = constraint;
    }
  }

  /** @internal */
  constructConstraintsParams() {
    const locations: GeoLocation[] = [];
    let constraints = this.constraints;
    let parentInstance: Suggestions<any> | undefined;
    let parentData;
    const params: { locations?: GeoLocation[]; restrict_value?: boolean | undefined } = {};

    // Walk up the parent chain to get constraint data
    while (constraints instanceof HTMLElement) {
      parentInstance = (constraints as SuggestionsElement)[DATA_ATTR_KEY];
      if (!parentInstance) break;
      parentData = parentInstance?.selection?.data;
      if (parentData) break;
      constraints = parentInstance.constraints;
    }

    if (constraints instanceof HTMLElement && parentInstance) {
      parentData = new ConstraintLocation(parentData, parentInstance).getFields();

      if (parentData) {
        // if send city_fias_id for city request
        // then no cities will responded
        if (this.bounds.own.includes("city")) {
          delete parentData.city_fias_id;
        }
        params.locations = [parentData];
        params.restrict_value = true;
      }
    } else if (!(constraints instanceof HTMLElement)) {
      for (const constraint of Object.values(constraints)) {
        locations.push(...constraint.getFields());
      }

      if (locations.length > 0) {
        params.locations = locations;
        params.restrict_value = this.options.restrict_value;
      }
    }

    return params;
  }

  /**
   * Returns label of the first constraint (if any), empty string otherwise
   * @internal
   */
  getFirstConstraintLabel() {
    if (this.constraints instanceof HTMLElement) {
      return "";
    }
    return Object.values(this.constraints)[0]?.label ?? "";
  }

  /** @internal */
  bindToParent() {
    const parentEl = this.constraints;
    if (!(parentEl instanceof HTMLElement)) return;

    this.parentAbortController = new AbortController();
    const { signal } = this.parentAbortController;

    parentEl.addEventListener(
      "suggestions-select",
      (e: Event) => {
        const valueChanged = (e as CustomEvent<unknown[] | undefined>).detail?.[1];
        // Don't clear if parent has been just enriched
        if (valueChanged) {
          this.clear();
        }
      },
      { signal },
    );

    parentEl.addEventListener("suggestions-invalidateselection", () => this.clear(), { signal });
    parentEl.addEventListener("suggestions-clear", () => this.clear(), { signal });
    parentEl.addEventListener("suggestions-dispose", () => this.onParentDispose(), { signal });
  }

  /** @internal */
  unbindFromParent() {
    this.parentAbortController?.abort();
    this.parentAbortController = null;
  }

  /** @internal */
  onParentDispose() {
    this.unbindFromParent();
  }

  /** @internal */
  getParentInstance() {
    if (this.constraints instanceof HTMLElement) {
      return (this.constraints as SuggestionsElement)[DATA_ATTR_KEY] || null;
    }
    return null;
  }

  /** @internal */
  shareWithParent(suggestion: SuggestionRecord) {
    const parentInstance = this.getParentInstance();

    if (!parentInstance || parentInstance.type !== this.type || belongsToArea(suggestion, parentInstance)) {
      return;
    }

    parentInstance.shareWithParent(suggestion);
    parentInstance.setSuggestion(suggestion);
  }

  /**
   * Pick only fields that are absent in restriction
   * @internal
   */
  getUnrestrictedData<D extends Record<string, unknown>>(data: D) {
    const restrictedKeys: string[] = [];
    let unrestrictedData: Record<string, unknown> = {};
    let maxSpecificity = -1;

    // Find most specific location that could restrict current data
    if (!(this.constraints instanceof HTMLElement)) {
      for (const constraint of Object.values(this.constraints)) {
        for (const location of constraint.locations) {
          if (location.containsData(data) && location.specificity > maxSpecificity) {
            maxSpecificity = location.specificity;
          }
        }
      }
    }

    if (maxSpecificity >= 0) {
      // Для городов-регионов нужно также отсечь и город
      if (data.region_kladr_id && data.region_kladr_id === data.city_kladr_id) {
        restrictedKeys.push(...(this.type.dataComponentsById?.city?.fields ?? []));
      }

      // Collect all fieldnames from all restricted components
      for (const component of (this.type.dataComponents ?? []).slice(0, maxSpecificity + 1)) {
        restrictedKeys.push(...component.fields);
      }

      // Copy skipping restricted fields
      for (const [key, value] of Object.entries(data)) {
        if (!restrictedKeys.includes(key)) {
          unrestrictedData[key] = value;
        }
      }
    } else {
      unrestrictedData = data;
    }

    return unrestrictedData as Partial<D>;
  }
}

export { Suggestions };
