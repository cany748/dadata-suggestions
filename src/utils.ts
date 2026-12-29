import { CLASSES, WORD_DELIMITERS, WORD_PARTS_DELIMITERS } from "./constants";
import type { FormatResultOptions, Suggestion } from "./types";

export const trigger = (element: EventTarget, eventName: string, detail?: unknown[]): void => {
  const event = new CustomEvent(eventName, {
    bubbles: true,
    cancelable: true,
    detail,
  });
  element.dispatchEvent(event);
};

/**
 * Возвращает карту объектов по их `id`; заодно добавляет объектам порядковый номер `index`
 */
export const indexObjectsById = <T extends { id: string }>(objects: readonly T[]) => {
  const result: Record<string, T & { index: number }> = {};

  for (const [index, obj] of objects.entries()) {
    result[obj.id] = { ...obj, index };
  }

  return result;
};

export const isPlainObject = (value: unknown): value is Record<string, unknown> => {
  if (typeof value !== "object" || value === null) return false;
  const proto: unknown = Object.getPrototypeOf(value);
  return proto === null || proto === Object.prototype;
};

let idCounter = 0;
/**
 * Возвращает автоинкрементный идентификатор.
 */
export const generateId = (prefix = "") => {
  return prefix + ++idCounter;
};

/**
 * Эскейпирует символы RegExp-шаблона обратным слешем
 * (для передачи в конструктор регулярных выражений)
 */
export const escapeRegExChars = (value: string) => {
  return value.replace(/[-[\]/{}()*+?.\\^$|]/g, String.raw`\$&`);
};

/**
 * Приводит слово к нижнему регистру и заменяет ё → е
 */
export const formatToken = (token: string) => {
  return token && token.toLowerCase().replace(/ё/gi, "е");
};

/**
 * Разность массивов: ([1,2,3,4], [2,4,5,6]) => [1,3]
 * Исходные массивы не меняются.
 */
export const arrayMinus = (array1: string[], array2?: string[]) => {
  if (!array2 || array2.length === 0) {
    return array1;
  }
  return array1.filter((el) => {
    return !array2.includes(el);
  });
};

export const serialize = (data: unknown) => {
  return JSON.stringify(data, (_, value: unknown) => (value === null ? undefined : value));
};

export const buildCacheKey = (params: Record<string, unknown> = {}) => {
  const keys = Object.keys(params).sort();
  return keys.map((key) => `${key}=${JSON.stringify(params[key])}`).join("&");
};

export const objectsEqual = (a: unknown, b: unknown): boolean => {
  if (a === b) return true;

  if (a && b && typeof a == "object" && typeof b == "object") {
    const objA = a as Record<string, unknown>;
    const objB = b as Record<string, unknown>;
    const keys = Object.keys(a);
    const length = keys.length;

    if (length !== Object.keys(b).length) return false;

    for (let i = length; i-- !== 0;) {
      const key = keys[i];
      if (!key || !Object.hasOwn(b, key)) return false;
    }

    for (let i = length; i-- !== 0;) {
      const key = keys[i];
      if (!key) continue;

      if (!objectsEqual(objA[key], objB[key])) return false;
    }

    return true;
  }

  // eslint-disable-next-line no-self-compare
  return a !== a && b !== b;
};

/**
 * Проверяет, что указанные поля в объекте заполнены.
 */
export const fieldsAreNotEmpty = (obj: unknown, fields: string[]) => {
  if (!isPlainObject(obj)) {
    return false;
  }
  let result = true;
  for (const field of fields) {
    result = !!obj[field];
    if (!result) return result;
  }
  return result;
};

const WORD_PARTS_SPLITTER = new RegExp(`[${WORD_PARTS_DELIMITERS}]+`, "g");

/**
 * Разбивает составные слова на части
 * и дописывает их к исходному массиву.
 */
const withSubTokens = (tokens: string[]) => {
  let result: string[] = [];
  for (const token of tokens) {
    const subtokens = token.split(WORD_PARTS_SPLITTER);
    result.push(token);
    if (subtokens.length > 1) {
      result = [...result, ...subtokens.filter((e) => !!e)];
    }
  }
  return result;
};

const WORD_SPLITTER = new RegExp(`[${WORD_DELIMITERS}]+`, "g");

/**
 * Возвращает список слов из строки.
 * При этом первыми по порядку идут «предпочтительные» слова
 * (те, что не входят в список «нежелательных»).
 * Составные слова тоже разбивает на части.
 */
export const tokenize = (value: string, unformattableTokens?: string[]) => {
  let tokens = formatToken(value)
    .split(WORD_SPLITTER)
    .filter((e) => !!e);
  // Move unformattableTokens to the end.
  // This will help to apply them only if no other tokens match
  const preferredTokens = arrayMinus(tokens, unformattableTokens);
  const otherTokens = arrayMinus(tokens, preferredTokens);
  tokens = withSubTokens([...preferredTokens, ...otherTokens]);
  return tokens;
};

/**
 * Заменяет слова на составные части.
 */
export const splitTokens = (tokens: string[]) => {
  let result: string[] = [];
  for (const token of tokens) {
    const subtokens = token.split(WORD_PARTS_SPLITTER);
    result = [...result, ...subtokens.filter((e) => !!e)];
  }
  return result;
};

/**
 * Нормализует строку, разбивает на слова,
 * отсеивает стоп-слова из списка.
 * Расклеивает буквы и цифры, написанные слитно.
 */
export const split = (str: string, stopwords?: string[]) => {
  const cleanStr = str
    .toLowerCase()
    .replace("ё", "е")
    .replace(/(\d+)([а-я]{2,})/g, "$1 $2")
    .replace(/([а-я]+)(\d+)/g, "$1 $2");

  const words = cleanStr.split(WORD_SPLITTER).filter((e) => !!e);
  if (words.length === 0) {
    return [];
  }
  const lastWord = words.pop()!;
  const goodWords: string[] = arrayMinus(words, stopwords);
  goodWords.push(lastWord);
  return goodWords;
};

const nowrapLinkedParts = (formattedStr: string) => {
  const delimitedParts = formattedStr.split(", ");
  // string has no delimiters, should not wrap
  if (delimitedParts.length === 1) {
    return formattedStr;
  }
  // disable word-wrap inside delimited parts
  return delimitedParts
    .map((part) => {
      return `<span class="${CLASSES.nowrap}">${part}</span>`;
    })
    .join(", ");
};

const escapeHtmlMap = {
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
  "'": "&#x27;",
  "/": "&#x2F;",
} as const;

export const escapeHtml = (str: string) => str.replaceAll(/[&<>"'/]/g, (ch) => escapeHtmlMap[ch as keyof typeof escapeHtmlMap]);

/**
 * Makes HTML contents for suggestion item
 */
export const highlightMatches = (value: string | null | undefined, currentValue: string, options?: FormatResultOptions) => {
  if (!value) return "";

  type Chunk = { text: string; matched?: boolean } & (
    { matchable: true; formatted: string; hasUpperCase?: boolean } | { matchable?: false; formatted?: string }
  );
  const chunks: Chunk[] = [];
  const unformattableTokens = options && options.unformattableTokens;
  let maxLength = options && options.maxLength;
  const rWords = new RegExp(`([^${WORD_DELIMITERS}]*)([${WORD_DELIMITERS}]*)`, "g");
  let match;
  let i: number;

  const tokens = tokenize(currentValue, unformattableTokens);

  const tokenMatchers = tokens.map((token) => {
    return new RegExp(
      `^((.*)([${WORD_PARTS_DELIMITERS}]+))?` +
        `(${escapeRegExChars(token)})` +
        `([^${WORD_PARTS_DELIMITERS}]*[${WORD_PARTS_DELIMITERS}]*)`,
      "i",
    );
  });

  // parse string by words
  // eslint-disable-next-line no-cond-assign
  while ((match = rWords.exec(value)) && match[0]) {
    const word = match[1] ?? "";
    chunks.push({
      text: word,

      // upper case means a word is a name and can be highlighted even if presents in unformattableTokens
      hasUpperCase: word.toLowerCase() !== word,
      formatted: formatToken(word),
      matchable: true,
    });
    if (match[2]) {
      chunks.push({
        text: match[2],
      });
    }
  }

  // use simple loop because length can change
  for (i = 0; i < chunks.length; i++) {
    const chunk = chunks[i]!;
    if (chunk.matchable && !chunk.matched && (!unformattableTokens?.includes(chunk.formatted) || chunk.hasUpperCase)) {
      for (const matcher of tokenMatchers) {
        const $tokenMatch = matcher.exec(chunk.formatted);
        let length;
        let nextIndex = i + 1;

        if ($tokenMatch) {
          const tokenMatch = {
            before: $tokenMatch[1] || "",
            beforeText: $tokenMatch[2] || "",
            beforeDelimiter: $tokenMatch[3] || "",
            text: $tokenMatch[4] || "",
            after: $tokenMatch[5] || "",
          };

          if (tokenMatch.before) {
            // insert chunk before current
            chunks.splice(
              i,
              0,
              {
                text: chunk.text.slice(0, tokenMatch.beforeText.length),
                formatted: tokenMatch.beforeText,
                matchable: true,
              },
              {
                text: tokenMatch.beforeDelimiter,
              },
            );
            nextIndex += 2;

            length = tokenMatch.before.length;
            chunk.text = chunk.text.slice(length);
            chunk.formatted = chunk.formatted.slice(length);
            i--;
          }

          length = tokenMatch.text.length + tokenMatch.after.length;
          if (chunk.formatted.length > length) {
            chunks.splice(nextIndex, 0, {
              text: chunk.text.slice(length),
              formatted: chunk.formatted.slice(length),
              matchable: true,
            });
            chunk.text = chunk.text.slice(0, Math.max(0, length));
            chunk.formatted = chunk.formatted.slice(0, Math.max(0, length));
          }

          if (tokenMatch.after) {
            length = tokenMatch.text.length;
            chunks.splice(nextIndex, 0, {
              text: chunk.text.slice(length),
              formatted: chunk.formatted.slice(length),
            });
            chunk.text = chunk.text.slice(0, Math.max(0, length));
            chunk.formatted = chunk.formatted.slice(0, Math.max(0, length));
          }
          chunk.matched = true;
          break;
        }
      }
    }
  }

  if (maxLength) {
    for (i = 0; i < chunks.length && maxLength >= 0; i++) {
      const chunk = chunks[i]!;
      maxLength -= chunk.text.length;
      if (maxLength < 0) {
        chunk.text = `${chunk.text.slice(0, Math.max(0, chunk.text.length + maxLength))}...`;
      }
    }
    chunks.length = i;
  }

  const formattedStr = chunks
    .map((chunk) => {
      let text = escapeHtml(chunk.text);

      if (text && chunk.matched) {
        text = `<strong>${text}</strong>`;
      }
      return text;
    })
    .join("");
  return nowrapLinkedParts(formattedStr);
};

export const makeSuggestionLabel = (
  suggestions: Suggestion<Record<string, unknown>>[],
  suggestion: Suggestion<Record<string, unknown>>,
  fieldNames?: Record<string, string>,
) => {
  const hasSameValues = suggestions.some((s) => s.value === suggestion.value && s !== suggestion);
  if (!fieldNames || !suggestion.data || !hasSameValues) {
    return;
  }

  const nameData = {} as Record<string, string>;

  for (const field of Object.keys(fieldNames)) {
    const value = suggestion.data[field];
    if (typeof value === "string" && value) {
      nameData[field] = formatToken(value);
    }
  }

  if (Object.keys(nameData).length === 0) {
    return;
  }

  const rWords = new RegExp(`([^${WORD_DELIMITERS}]*)([${WORD_DELIMITERS}]*)`, "g");
  let match;
  let word: string | undefined;
  const labels = [] as string[];

  // eslint-disable-next-line no-cond-assign
  while ((match = rWords.exec(formatToken(suggestion.value))) && (word = match[1])) {
    for (const [i, value] of Object.entries(nameData)) {
      if (value === word) {
        labels.push(fieldNames[i]!);
        delete nameData[i];
        break;
      }
    }
  }

  return labels.length > 0 ? escapeHtml(labels.join(", ")) : undefined;
};
