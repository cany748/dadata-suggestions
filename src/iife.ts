import { installJQueryPlugin } from "./jquery";
import type { JQueryStatic } from "./jquery";

export { HttpError, Suggestions, getBoundedValue, getLocation } from "./suggestions";
export { DATA_ATTR_KEY } from "./constants";
export { installJQueryPlugin } from "./jquery";

const { jQuery } = globalThis as { jQuery?: JQueryStatic };
if (jQuery) {
  installJQueryPlugin(jQuery);
}
