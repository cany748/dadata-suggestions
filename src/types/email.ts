import { matchers } from "../matchers";
import type { SuggestionEmail, SuggestionsType } from "../types";

const EMAIL_TYPE = {
  urlSuffix: "email",
  noSuggestionsHint: false,
  matchers: [matchers.matchByNormalizedQuery()],
  isQueryRequestable(query) {
    return this.options.suggest_local || query.includes("@");
  },
} satisfies SuggestionsType<SuggestionEmail>;

export { EMAIL_TYPE };
