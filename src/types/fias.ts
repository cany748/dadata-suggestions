import { fieldsAreNotEmpty, highlightMatches, indexObjectsById, isPlainObject } from "../utils";
import { matchers } from "../matchers";
import type { ComposeValueOptions, DataComponent, SuggestionFias, SuggestionsType } from "../types";
import { ADDRESS_STOPWORDS, getSuggestionValue } from "./address";

const FIAS_COMPONENTS = [
  { id: "kladr_id", fields: ["kladr_id"], forBounds: false, forLocations: true },
  { id: "region_fias_id", fields: ["region_fias_id"], forBounds: false, forLocations: true },
  {
    id: "region_type_full",
    fields: ["region_type_full"],
    forBounds: false,
    forLocations: true,
    kladrFormat: { digits: 2, zeros: 11 },
    fiasType: "region_fias_id",
  },
  {
    id: "region",
    fields: ["region", "region_type", "region_type_full", "region_with_type"],
    forBounds: true,
    forLocations: true,
    kladrFormat: { digits: 2, zeros: 11 },
    fiasType: "region_fias_id",
  },
  { id: "area_fias_id", fields: ["area_fias_id"], forBounds: false, forLocations: true },
  {
    id: "area_type_full",
    fields: ["area_type_full"],
    forBounds: false,
    forLocations: true,
    kladrFormat: { digits: 5, zeros: 8 },
    fiasType: "area_fias_id",
  },
  {
    id: "area",
    fields: ["area", "area_type", "area_type_full", "area_with_type"],
    forBounds: true,
    forLocations: true,
    kladrFormat: { digits: 5, zeros: 8 },
    fiasType: "area_fias_id",
  },
  { id: "city_fias_id", fields: ["city_fias_id"], forBounds: false, forLocations: true },
  {
    id: "city_type_full",
    fields: ["city_type_full"],
    forBounds: false,
    forLocations: true,
    kladrFormat: { digits: 8, zeros: 5 },
    fiasType: "city_fias_id",
  },
  {
    id: "city",
    fields: ["city", "city_type", "city_type_full", "city_with_type"],
    forBounds: true,
    forLocations: true,
    kladrFormat: { digits: 8, zeros: 5 },
    fiasType: "city_fias_id",
  },
  { id: "city_district_fias_id", fields: ["city_district_fias_id"], forBounds: false, forLocations: true },
  {
    id: "city_district_type_full",
    fields: ["city_district_type_full"],
    forBounds: false,
    forLocations: true,
    kladrFormat: { digits: 11, zeros: 2 },
    fiasType: "city_district_fias_id",
  },
  {
    id: "city_district",
    fields: ["city_district", "city_district_type", "city_district_type_full", "city_district_with_type"],
    forBounds: true,
    forLocations: true,
    kladrFormat: { digits: 11, zeros: 2 },
    fiasType: "city_district_fias_id",
  },
  { id: "settlement_fias_id", fields: ["settlement_fias_id"], forBounds: false, forLocations: true },
  {
    id: "settlement_type_full",
    fields: ["settlement_type_full"],
    forBounds: false,
    forLocations: true,
    kladrFormat: { digits: 11, zeros: 2 },
    fiasType: "settlement_fias_id",
  },
  {
    id: "settlement",
    fields: ["settlement", "settlement_type", "settlement_type_full", "settlement_with_type"],
    forBounds: true,
    forLocations: true,
    kladrFormat: { digits: 11, zeros: 2 },
    fiasType: "settlement_fias_id",
  },
  { id: "planning_structure_fias_id", fields: ["planning_structure_fias_id"], forBounds: false, forLocations: true },
  {
    id: "planning_structure_type_full",
    fields: ["planning_structure_type_full"],
    forBounds: false,
    forLocations: true,
    kladrFormat: { digits: 15, zeros: 2 },
    fiasType: "planning_structure_fias_id",
  },
  {
    id: "planning_structure",
    fields: ["planning_structure", "planning_structure_type", "planning_structure_type_full", "planning_structure_with_type"],
    forBounds: true,
    forLocations: true,
    kladrFormat: { digits: 15, zeros: 2 },
    fiasType: "planning_structure_fias_id",
  },
  { id: "street_fias_id", fields: ["street_fias_id"], forBounds: false, forLocations: true },
  {
    id: "street_type_full",
    fields: ["street_type_full"],
    forBounds: false,
    forLocations: true,
    kladrFormat: { digits: 15, zeros: 2 },
    fiasType: "street_fias_id",
  },
  {
    id: "street",
    fields: ["street", "street_type", "street_type_full", "street_with_type"],
    forBounds: true,
    forLocations: true,
    kladrFormat: { digits: 15, zeros: 2 },
    fiasType: "street_fias_id",
  },
  {
    id: "house",
    fields: ["house", "house_type", "block_type", "block", "building_type", "building"],
    forBounds: true,
    forLocations: false,
    kladrFormat: { digits: 19 },
  },
] as const satisfies readonly DataComponent[];

const join = (parts: (string | null | undefined)[], separator = " ") => parts.filter((e) => !!e).join(separator);

const composeValue = (data: Partial<SuggestionFias>, options?: ComposeValueOptions) => {
  let region = data.region_with_type || join([data.region, data.region_type]) || data.region_type_full;
  const area = data.area_with_type || join([data.area_type, data.area]) || data.area_type_full;
  const city = data.city_with_type || join([data.city_type, data.city]) || data.city_type_full;
  const settlement = data.settlement_with_type || join([data.settlement_type, data.settlement]) || data.settlement_type_full;
  let cityDistrict = data.city_district_with_type || join([data.city_district_type, data.city_district]) || data.city_district_type_full;
  const planningStructure =
    data.planning_structure_with_type || join([data.planning_structure_type, data.planning_structure]) || data.planning_structure_type_full;
  const street = data.street_with_type || join([data.street_type, data.street]) || data.street_type_full;
  const house = join([data.house_type, data.house, data.block_type, data.block, data.building_type, data.building]);
  const flat = join([data.flat_type, data.flat]);
  const postalBox = data.postal_box && `а/я ${data.postal_box}`;

  // если регион совпадает с городом (г Москва, г Москва), то не показываем регион
  if (region === city) {
    region = "";
  }

  // не показываем район, если он явно запрещен или взят из ОКАТО (у него пустой city_district_fias_id)
  if (!options?.saveCityDistrict && (options?.excludeCityDistrict || (cityDistrict && !data.city_district_fias_id))) {
    cityDistrict = "";
  }

  return join([data.country, region, area, city, cityDistrict, settlement, planningStructure, street, house, flat, postalBox], ", ");
};

export const FIAS_TYPE = {
  urlSuffix: "fias",
  noSuggestionsHint: "Неизвестный адрес",
  matchers: [matchers.matchByNormalizedQuery(ADDRESS_STOPWORDS), matchers.matchByWordsAddress(ADDRESS_STOPWORDS)],
  dataComponents: FIAS_COMPONENTS,
  dataComponentsById: indexObjectsById(FIAS_COMPONENTS),
  unformattableTokens: ADDRESS_STOPWORDS,
  isDataComplete(suggestion) {
    const data = suggestion.data;

    return !isPlainObject(data) || fieldsAreNotEmpty(data, [this.bounds.to || "house"]);
  },
  composeValue,
  formatResult(value, currentValue, suggestion, options) {
    return this.wrapFormattedValue(highlightMatches(value, currentValue, options), suggestion);
  },
  getSuggestionValue,
} satisfies SuggestionsType<SuggestionFias>;
