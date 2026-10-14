export const KEYS = {
  ENTER: "Enter",
  ESC: "Escape",
  TAB: "Tab",
  SPACE: " ",
  UP: "ArrowUp",
  DOWN: "ArrowDown",
};

export const KEY_CODES: Record<number, string> = {
  13: KEYS.ENTER,
  27: KEYS.ESC,
  9: KEYS.TAB,
  32: KEYS.SPACE,
  38: KEYS.UP,
  40: KEYS.DOWN,
};

export const CLASSES = {
  active: "suggestions-active",
  hint: "suggestions-hint",
  live: "suggestions-live",
  mobile: "suggestions-mobile",
  nowrap: "suggestions-nowrap",
  promo: "suggestions-promo",
  selected: "suggestions-selected",
  suggestion: "suggestions-suggestion",
  subtext: "suggestions-subtext",
  subtext_inline: "suggestions-subtext suggestions-subtext_inline",
  subtext_delimiter: "suggestions-subtext-delimiter",
  subtext_label: "suggestions-subtext suggestions-subtext_label",
  removeConstraint: "suggestions-remove",
  value: "suggestions-value",
};

export const DATA_ATTR_KEY = "suggestions";
export const WORD_DELIMITERS = String.raw`\s"'~\*\.,:\|\[\]\(\)\{\}<>№`;
export const WORD_PARTS_DELIMITERS = String.raw`\-\+\\\?!@#$%^&`;
