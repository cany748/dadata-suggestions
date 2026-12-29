import { Suggestions } from "@/suggestions";

// Проверяется через `pnpm type-check`: значения по умолчанию можно менять на любые допустимые значения опций
export const customizeDefaultOptions = () => {
  Suggestions.defaultOptions.token = "123";
  Suggestions.defaultOptions.autoSelectFirst = true;
  Suggestions.defaultOptions.headers = { "X-Custom": "1" };
  Suggestions.defaultOptions.onSelect = () => {};
};
