import { DATA_ATTR_KEY } from "./constants";
import { Suggestions } from "./suggestions";
import type { Options, SuggestionsInput } from "./types";

type JQueryCollection = ArrayLike<HTMLElement> & {
  first: () => JQueryCollection;
  each: (callback: (index: number, element: HTMLElement) => void) => JQueryCollection;
};

type JQueryEvent = { originalEvent?: Event; handleObj: { handler: (...args: unknown[]) => unknown } };

export type JQueryStatic = {
  (element: unknown): JQueryCollection;
  fn: object;
  event: { special: Record<string, object> };
  Suggestions?: typeof Suggestions;
};

const EVENTS = ["select", "selectnothing", "invalidateselection", "fixdata", "set", "clear", "dispose"];

type SuggestionsElement = HTMLElement & { [DATA_ATTR_KEY]?: Suggestions<string> };

/**
 * Подключает `$.fn.suggestions` и `$.Suggestions`, как в suggestions-jquery.
 * Обработчики `$(input).on("suggestions-select", (e, suggestion, changed) => {})` получают аргументы события,
 * `beforeRender` получает контейнер в виде jQuery-коллекции.
 */
export const installJQueryPlugin = ($: JQueryStatic) => {
  $.Suggestions = Suggestions;

  Object.defineProperties(Suggestions.prototype, {
    el: {
      configurable: true,
      get(this: Suggestions<string>) {
        return $(this.element);
      },
    },
    $container: {
      configurable: true,
      get(this: Suggestions<string>) {
        return this.container ? $(this.container) : null;
      },
    },
    $wrapper: {
      configurable: true,
      get(this: Suggestions<string>) {
        return this.wrapper ? $(this.wrapper) : null;
      },
    },
    getRenderContainer: {
      configurable: true,
      writable: true,
      value(this: Suggestions<string>) {
        return $(this.container);
      },
    },
  });

  for (const name of EVENTS) {
    $.event.special[`suggestions-${name}`] = {
      handle(this: Element, event: JQueryEvent, ...args: unknown[]) {
        const detail = event.originalEvent instanceof CustomEvent ? (event.originalEvent.detail as unknown) : undefined;
        const eventArgs: unknown[] = Array.isArray(detail) ? detail : args;
        return event.handleObj.handler.call(this, event, ...eventArgs);
      },
    };
  }

  Object.assign($.fn, {
    suggestions(this: JQueryCollection, options?: Options<string> | string, args?: unknown) {
      // Without arguments returns instance of the first matched element
      if (options === undefined) {
        return (this.first()[0] as SuggestionsElement | undefined)?.[DATA_ATTR_KEY];
      }

      return this.each((_index, element) => {
        const instance = (element as SuggestionsElement)[DATA_ATTR_KEY];

        if (typeof options === "string") {
          const method = (instance as unknown as Record<string, unknown> | undefined)?.[options];
          if (typeof method === "function") {
            (method as (arg: unknown) => unknown).call(instance, args);
          }
        } else {
          instance?.dispose();
          // the instance is stored on the element and returned by `$(element).suggestions()`
          // eslint-disable-next-line no-new
          new Suggestions(element as SuggestionsInput, options);
        }
      });
    },
  });
};
