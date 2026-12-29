import type { Suggestions } from "./suggestions";

export type Suggestion<T> = {
  value: string;
  unrestricted_value: string;
  data: T;
};

export type SuggestionName = {
  /** Пол */
  gender: "FEMALE" | "MALE" | "UNKNOWN";
  /** Имя */
  name: string | null;
  /** Отчество */
  patronymic: string | null;
  /**
   * Код качества
   * - 0 - если все части ФИО найдены в справочниках.
   * - 1 - если в ФИО есть часть не из справочника
   */
  qc: "0" | "1";
  /** Не используeтся */
  source: null;
  /** Фамилия */
  surname: string | null;
};

export type SuggestionAddress = {
  /** Индекс */
  postal_code: string | null;
  /** Страна */
  country: string;
  /** Двухсимвольный код страны ISO 3166 */
  country_iso_code: string;
  /** Федеральный округ */
  federal_district: string | null;
  /** ФИАС-код региона - Geonames */
  region_fias_id: string;
  /** КЛАДР-код региона */
  region_kladr_id: string;
  /** Код региона ISO 3166 */
  region_iso_code: string;
  /** Регион с типом */
  region_with_type: string;
  /** Тип региона (сокращенный) */
  region_type: string;
  /** Тип региона */
  region_type_full: string;
  /** Регион */
  region: string;
  /** ФИАС-код района - Geonames */
  area_fias_id: string | null;
  /** КЛАДР-код района в регионе */
  area_kladr_id: string | null;
  /** Район в регионе с типом */
  area_with_type: string | null;
  /** Тип района в регионе (сокращенный) */
  area_type: string | null;
  /** Тип района в регионе */
  area_type_full: string | null;
  /** Район в регионе */
  area: string | null;
  /** ФИАС-код города - Geonames */
  city_fias_id: string | null;
  /** КЛАДР-код города */
  city_kladr_id: string | null;
  /** Город с типом */
  city_with_type: string | null;
  /** Тип города (сокращенный) */
  city_type: string | null;
  /** Тип города */
  city_type_full: string | null;
  /** Город */
  city: string | null;
  /** Административный округ (только для Москвы) */
  city_area: string | null;
  /** Не используeтся */
  city_district_fias_id: null;
  /** Не используeтся */
  city_district_kladr_id: null;
  /**
   * Адм. район города с типом
   *
   * Поля заполняются при выборе конкретной подсказки или через метод API findById. До этого они пустые.
   */
  city_district_with_type: string | null;
  /**
   * Тип адм. района города (сокращенный)
   *
   * Поля заполняются при выборе конкретной подсказки или через метод API findById. До этого они пустые.
   */
  city_district_type: string | null;
  /**
   * Тип адм. района города
   *
   * Поля заполняются при выборе конкретной подсказки или через метод API findById. До этого они пустые.
   */
  city_district_type_full: string | null;
  /**
   * Адм. район города
   *
   * Поля заполняются при выборе конкретной подсказки или через метод API findById. До этого они пустые.
   */
  city_district: string | null;
  /** ФИАС-код нас. пункта - Geonames */
  settlement_fias_id: string | null;
  /** КЛАДР-код нас. пункта */
  settlement_kladr_id: string | null;
  /** Населенный пункт с типом */
  settlement_with_type: string | null;
  /** Тип населенного пункта (сокращенный) */
  settlement_type: string | null;
  /** Тип населенного пункта */
  settlement_type_full: string | null;
  /** Населенный пункт */
  settlement: string | null;
  /** ФИАС-код улицы - Geonames */
  street_fias_id: string | null;
  /** КЛАДР-код улицы */
  street_kladr_id: string | null;
  /** Улица с типом */
  street_with_type: string | null;
  /** Тип улицы (сокращенный) */
  street_type: string | null;
  /** Тип улицы */
  street_type_full: string | null;
  /** Улица */
  street: string | null;
  /** ФИАС-код участка */
  stead_fias_id: string | null;
  /** Кадастровый номер участка */
  stead_cadnum: string | null;
  /** Тип участка (сокращенный) */
  stead_type: string | null;
  /** Тип участка */
  stead_type_full: string | null;
  /** Участок */
  stead: string | null;
  /** ФИАС-код дома - Geonames */
  house_fias_id: string | null;
  /** КЛАДР-код дома */
  house_kladr_id: string | null;
  /** Кадастровый номер дома */
  house_cadnum: string | null;
  /** Количество квартир в доме */
  house_flat_count: string | null;
  /** Тип дома (сокращенный) */
  house_type: string | null;
  /** Тип дома */
  house_type_full: string | null;
  /** Дом */
  house: string | null;
  /** Тип корпуса/строения (сокращенный) */
  block_type: string | null;
  /** Тип корпуса/строения */
  block_type_full: string | null;
  /** Корпус/строение */
  block: string | null;
  /** Не используeтся */
  entrance: null;
  /** Не используeтся */
  floor: null;
  /** ФИАС-код квартиры */
  flat_fias_id: string | null;
  /** Кадастровый номер квартиры */
  flat_cadnum: string | null;
  /** Тип квартиры (сокращенный) */
  flat_type: string | null;
  /** Тип квартиры */
  flat_type_full: string | null;
  /** Квартира */
  flat: string | null;
  /** Площадь квартиры */
  flat_area: string | null;
  /** Рыночная стоимость м² */
  square_meter_price: string | null;
  /** Рыночная стоимость квартиры */
  flat_price: string | null;
  /** ФИАС-код комнаты */
  room_fias_id: string | null;
  /** Кадастровый номер комнаты */
  room_cadnum: string | null;
  /** Тип комнаты (сокращенный) */
  room_type: string | null;
  /** Тип комнаты */
  room_type_full: string | null;
  /** Комната */
  room: string | null;
  /** Абонентский ящик */
  postal_box: string | null;
  /** ФИАС-код адреса - Geonames */
  fias_id: string;
  /** Не используeтся */
  fias_code: null;
  /**
   * Уровень детализации, до которого адрес найден в ФИАС:
   * - 0 — страна
   * - 1 — регион
   * - 3 — район
   * - 4 — город
   * - 5 — район города
   * - 6 — населенный пункт
   * - 7 — улица
   * - 8 — дом
   * - 9 — квартира
   * - 65 — планировочная структура
   * - 75 — земельный участок
   * - -1 — иностранный или пустой.
   */
  fias_level: string;
  /**
   * Признак актуальности адреса в ФИАС:
   * - 0 — актуальный
   * - 1-50 — переименован
   * - 51 — переподчинен
   * - 99 — удален
   */
  fias_actuality_state: string;
  /** КЛАДР-код адреса */
  kladr_id: string;
  /** Идентификатор объекта в международной базе GeoNames. */
  geoname_id: string | null;
  /**
   * Признак центра района или региона:
   * - 1 — центр района (Московская обл, Одинцовский р-н, г Одинцово)
   * - 2 — центр региона (Новосибирская обл, г Новосибирск)
   * - 3 — центр района и региона (Томская обл, г Томск)
   * - 4 — центральный район региона (Тюменская обл, Тюменский р-н)
   * - 0 — ничего из перечисленного (Московская обл, г Балашиха)
   */
  capital_marker: "1" | "2" | "3" | "4" | "0";
  /** Код ОКАТО */
  okato: string | null;
  /** Код ОКТМО */
  oktmo: string | null;
  /** Код ИФНС для физических лиц */
  tax_office: string | null;
  /** Код ИФНС для организаций */
  tax_office_legal: string | null;
  /** Часовой пояс */
  timezone: string | null;
  /** Координаты: широта */
  geo_lat: string | null;
  /** Координаты: долгота */
  geo_lon: string | null;
  /** Внутри кольцевой? */
  beltway_hit: string | null;
  /** Расстояние от кольцевой в километрах */
  beltway_distance: string | null;
  /**
   * Ближайшие станции метро (не более 3 станций в радиусе 5 км).
   *
   * Поля заполняются при выборе конкретной подсказки или через метод API findById. До этого они пустые.
   */
  metro:
    | {
        /** Название станции */
        name: string;
        /** Название линии */
        line: string;
        /** Расстояние до станции в километрах */
        distance: number;
      }[]
    | null;
  /** Не используeтся */
  divisions: null;
  /** Код точности координат:
   * - 0 — точные координаты
   * - 1 — ближайший дом
   * - 2 — улица
   * - 3 — населенный пункт
   * - 4 — город
   * - 5 — координаты не определены, отсутствуют в справочнике
   * - 6 — не загружен справочник с геокоординатами
   */
  qc_geo: "0" | "1" | "2" | "3" | "4" | "5" | "6";
  /** Не используeтся */
  qc_complete: null;
  /** Не используeтся */
  qc_house: null;
  /**
   * Список исторических названий объекта нижнего уровня.
   *
   * Если подсказка до улицы — это прошлые названия этой улицы, если до города — города.
   */
  history_values: string[] | null;
  /** Не используeтся */
  unparsed_parts: null;
  /**
   * - Для организаций — адрес как в ЕГРЮЛ.
   * - Для банков — адрес как в справочнике БИК.
   * - В остальных случаях — пустое.
   */
  source: string | null;
  /** Не используeтся */
  qc: null;
};

type PartyAuthorities = {
  /** Код гос. органа */
  type: string;
  /** Код отделения */
  code: string;
  /** Наименование отделения */
  name: string;
  /** Адрес отделения одной строкой */
  address: string | null;
};

type PartyDocument = {
  /** Тип документа */
  type: string;
  /** Серия документа */
  series: string | null;
  /** Номер документа */
  number: number | null;
  /** Дата выдачи */
  issue_date: number;
  /** Код подразделения */
  issue_authority: string | null;
};

type PartyInvalidity = {
  /** Код причины недостоверности */
  code: "PARTY" | "FTS" | "COURT" | "OTHER";
  /** Решение суда (только для code = COURT) */
  decision: {
    /** Наименование суда */
    court_name: string;
    /** Номер судебного решения */
    number: string;
    /** Дата судебного решения */
    date: number;
  } | null;
};

export type SuggestionParty = {
  /** КПП */
  kpp: string;
  /** Не используeтся */
  kpp_largest: null;
  /** Уставной капитал компании */
  capital: {
    /** Тип капитала */
    type: string;
    /** Размер капитала */
    value: number;
  } | null;
  /** Недостоверность сведений о компании */
  invalid: boolean | null;
  /** Руководитель */
  management: {
    /** ФИО руководителя */
    name: string;
    /** Должность руководителя */
    post: string;
    /** Дата вступления в должность */
    start_date: number;
    /** true, если в состав руководства входят дисквалифицированные лица */
    disqualified: boolean | null;
  } | null;
  /** Учредители компании */
  founders:
    | {
        /** ИНН учредителя */
        inn: string;
        /** ФИО учредителя (для физлиц) */
        fio: SuggestionName;
        /** Внутренний идентификатор */
        hid: string;
        /** Тип учредителя */
        type: "PHYSICAL" | "LEGAL";
        /** Доля учредителя */
        share: {
          /** Значение (для type = PERCENT и type = DECIMAL) */
          value: number;
          /** Тип значения */
          type: "PERCENT" | "DECIMAL" | "FRACTION";
          /** Числитель дроби (для type = FRACTION) */
          numerator?: number;
          /** Знаменатель дроби (для type = FRACTION) */
          denominator?: number;
        } | null;
        /** Недостоверность сведений об учредителе */
        invalidity: PartyInvalidity | null;
        /** Дата вступления в должность */
        start_date: number;
      }[]
    | null;

  /** Руководители компании */
  managers:
    | {
        /** ИНН руководителя */
        inn: string;
        /** ФИО руководителя (для физлиц) */
        fio: SuggestionName;
        /** Должность руководителя (для физлиц) */
        post: string;
        /** Внутренний идентификатор */
        hid: string;
        /**
         * Тип руководителя
         * - EMPLOYEE - сотрудник
         * - LEGAL - юрлицо
         */
        type: "EMPLOYEE" | "LEGAL";
        /** Недостоверность сведений о руководителе */
        invalidity: PartyInvalidity | null;
        /** Дата вступления в должность */
        start_date: number;
      }[]
    | null;
  /** Правопредшественники, только для юрлиц */
  predecessors:
    | {
        /** ОГРН предшественника */
        ogrn: string;
        /** ИНН предшественника */
        inn: string;
        /** Наименование предшественника */
        name: string;
      }[]
    | null;
  /** Правопреемники, только для юрлиц */
  successors:
    | {
        /** ОГРН преемника */
        ogrn: string;
        /** ИНН преемника */
        inn: string;
        /** Наименование преемника */
        name: string;
      }[]
    | null;
  /**
   * Тип подразделения
   * - MAIN — головная организация
   * - BRANCH — филиал
   */
  branch_type: "MAIN" | "BRANCH";
  /** Количество филиалов */
  branch_count: number;
  /** Не используeтся */
  source: null;
  /** Не используeтся */
  qc: null;
  /** Внутренний идентификатор */
  hid: string;
  /**
   * Тип организации
   * - LEGAL - юридическое лицо
   * - INDIVIDUAL - индивидуальный предприниматель
   */
  type: "LEGAL" | "INDIVIDUAL";
  /** Состояние */
  state: {
    /**
     * Статус организации
     * - ACTIVE - действующая
     * - LIQUIDATING - ликвидируется
     * - LIQUIDATED -ликвидирована
     * - REORGANIZING - в процессе присоединения к другому юрлицу, с последующей ликвидацией
     * - BANKRUPT - банкрот (с февраля 2021)
     */
    status: "ACTIVE" | "LIQUIDATING" | "LIQUIDATED" | "REORGANIZING" | "BANKRUPT";
    /**
     * Детальный статус
     *
     * https://github.com/hflabs/party-state/blob/master/party-state.cs
     */
    code: string | null;
    /** Дата актуальности сведений */
    actuality_date: number;
    /** Дата регистрации */
    registration_date: number;
    /** Дата ликвидации */
    liquidation_date: number | null;
  };
  /** Организационно-правовая форма */
  opf: {
    /** Версия справочника ОКОПФ */
    type: string;
    /** Код ОКОПФ */
    code: string;
    /** Полное название ОПФ */
    full: string;
    /** Краткое название ОПФ */
    short: string;
  };
  /** Наименование */
  name: {
    /** Полное наименование */
    full_with_opf: string;
    /** Краткое наименование */
    short_with_opf: string;
    /** Не используeтся */
    latin: null;
    /** Полное наименование без ОПФ. Генерируется на основе full_with_opf, может содержать ошибки */
    full: string;
    /** Краткое наименование без ОПФ. Генерируется на основе short_with_opf, может содержать ошибки */
    short: string;
  };
  /** ИНН */
  inn: string;
  /** ОГРН */
  ogrn: string;
  /** Код ОКПО */
  okpo: string | null;
  /** Код ОКАТО */
  okato: string | null;
  /** Код ОКТМО */
  oktmo: string | null;
  /** Код ОКОГУ */
  okogu: string | null;
  /** Код ОКФС */
  okfs: string | null;
  /** Код ОКВЭД */
  okved: string;
  /** Коды ОКВЭД дополнительных видов деятельности */
  okveds:
    | {
        /** Основной или нет */
        main: boolean;
        /** Версия справочника ОКВЭД */
        type: "2001" | "2014";
        /** Код по справочнику */
        code: string;
        /** Наименование по справочнику */
        name: string;
      }[]
    | null;
  /** Сведения о налоговой, ПФР и ФСС */
  authorities: {
    /** ИФНС регистрации */
    fts_registration: PartyAuthorities | null;
    /** ИФНС отчётности */
    fts_report: PartyAuthorities | null;
    /** Отделение Пенсионного фонда */
    pf: PartyAuthorities | null;
    /** Отделение Фонда соц. страхования */
    sif: PartyAuthorities | null;
  } | null;
  /** Документы */
  documents: {
    /** Свидетельство о регистрации в налоговой */
    fts_registration: PartyDocument | null;
    /** Сведения об учете в налоговом органе */
    fts_report: PartyDocument | null;
    /** Свидетельство о регистрации в Пенсионном фонде */
    pf_registration: PartyDocument | null;
    /** Свидетельство о регистрации в Фонде соц. страхования */
    sif_registration: PartyDocument | null;
    /** Запись в реестре малого и среднего предпринимательства */
    smb: PartyDocument | null;
  } | null;
  /** Лицензии */
  licenses: unknown[] | null;
  /** Финансовая информация */
  finance: {
    /** Система налогообложения организации */
    tax_system: string | null;
    /** Доходы по данным бухгалтерской отчетности */
    income: number | null;
    /** Расходы по данным бухгалтерской отчетности */
    expense: number | null;
    /** Выручка по данным бухгалтерской отчетности */
    revenue: number | null;
    /** Задолженность по налоговым платежам за позапрошлый год */
    debt: number | null;
    /** Наложенные штрафы за позапрошлый год */
    penalty: number | null;
    /** Год бухгалтерской отчестности */
    year: number | null;
  } | null;
  /** Адрес */
  address: Suggestion<SuggestionAddress> & {
    /** Недостоверность сведений об адресе */
    invalidity: PartyInvalidity | null;
  };
  /** Телефоны */
  phones: { value: string; unrestricted_value: string }[] | null;
  /** Адреса эл. почты */
  emails: { value: string; unrestricted_value: string }[] | null;
  /** Дата выдачи ОГРН */
  ogrn_date: number;
  /** Версия справочника ОКВЭД (2001 или 2014) */
  okved_type: "2001" | "2014";
  /** Количество сотрудников */
  employee_count: number;
};

export type SuggestionEmail = {
  /** Именная часть */
  local: string;
  /** Доменная часть */
  domain: string | null;
  /** Не используeтся */
  type: null;
  /** Не используeтся */
  source: null;
  /** Не используeтся */
  qc: null;
};

export type SuggestionBank = {
  /** Тип кредитной организации */
  opf: {
    /**
     * Код типа
     * - CBR — главное управление Банка России
     * - BANK — банк
     * - BANK_BRANCH — филиал банка
     * - NKO — небанковская кредитная организация (НКО)
     * - NKO_BRANCH — филиал НКО
     * - RKC — расчетно-кассовый центр
     * - TREASURY — территориальный орган Федерального казначейства
     * - OTHER — другой
     */
    type: "CBR" | "BANK" | "BANK_BRANCH" | "NKO" | "NKO_BRANCH" | "RKC" | "TREASURY" | "OTHER";
    /** Не используeтся */
    full: null;
    /** Не используeтся */
    short: null;
  };
  /** Наименование */
  name: {
    /** Платежное */
    payment: string;
    /** Не используeтся */
    full: null;
    /** Краткое */
    short: string;
  };
  /** БИК */
  bic: string;
  /** SWIFT */
  swift: string | null;
  /** ИНН */
  inn: string;
  /** КПП */
  kpp: string;
  /** Не используeтся */
  okpo: null;
  /** Корреспондентский счет */
  correspondent_account: string;
  /** Казначейские счета территориального ОФК */
  treasury_accounts: string[] | null;
  /** Регистрационный номер */
  registration_number: string;
  /** Город для платежного поручения (поля справочника Tnp + Nnp) */
  payment_city: string;
  /** Состояние */
  state: {
    /**
     * Статус
     * - ACTIVE — действующая
     * - LIQUIDATING — ликвидируется
     * - LIQUIDATED — ликвидирована
     *
     *  Статус LIQUIDATED в реальных данных не встречается, потому что Банк России не возвращает информацию о ликвидированных финансовых организациях.
     */
    status: "ACTIVE" | "LIQUIDATING" | "LIQUIDATED";
    /** Не используeтся */
    code: null;
    /** Дата актуальности сведений */
    actuality_date: number;
    /** Дата регистрации */
    registration_date: number;
    /** Дата ликвидации */
    liquidation_date: number | null;
  };
  /** Не используeтся */
  rkc: null;
  /** Заполняется только при вызове через метод API findById */
  cbr: null;
  /** Адрес регистрации */
  address: Suggestion<SuggestionAddress>;
  /** Не используeтся */
  phones: null;
};

export type SuggestionFms = {
  /** Код подразделения */
  code: string;
  /** Название подразделения в творительном падеже («кем выдан?») */
  name: string;
  /** Код региона (2 цифры) */
  region_code: string;
  /**
   * Вид подразделения
   * - 0 — подразделение ФМС
   * - 1 — ГУВД или МВД региона
   * - 2 — УВД или ОВД района или города
   * - 3 — отделение полиции
   */
  type: "0" | "1" | "2" | "3";
};

export type SuggestionFias = SuggestionAddress & {
  /** ФИАС-код элемента планировочной структуры */
  planning_structure_fias_id: string | null;
  /** КЛАДР-код элемента планировочной структуры */
  planning_structure_kladr_id: string | null;
  /** Элемент планировочной структуры с типом */
  planning_structure_with_type: string | null;
  /** Тип элемента планировочной структуры (сокращённый) */
  planning_structure_type: string | null;
  /** Тип элемента планировочной структуры */
  planning_structure_type_full: string | null;
  /** Элемент планировочной структуры */
  planning_structure: string | null;
  /** Тип строения (сокращённый) */
  building_type: string | null;
  /** Строение */
  building: string | null;
};

export type SuggestionCountry = {
  /** Цифровой код страны */
  code: string;
  /** Буквенный код альфа-2 */
  alfa2: string;
  /** Буквенный код альфа-3 */
  alfa3: string;
  /** Краткое наименование страны */
  name_short: string;
  /** Полное официальное наименование страны */
  name: string;
};

export type SuggestionCurrency = {
  /** Цифровой код валюты */
  code: string;
  /** Буквенный код валюты */
  strcode: string;
  /** Наименование валюты */
  name: string;
  /** Страна, в которой эта валюта является денежной единицей */
  country: string;
};

/** Запись справочника ОКВЭД 2 или ОКПД 2 */
export type SuggestionClassifier = {
  /** Индекс: раздел и код вместе */
  idx: string;
  /** Код раздела */
  razdel: string;
  /** Код */
  kod: string;
  /** Наименование */
  name: string;
};

export type SuggestionFnsUnit = {
  /** Код инспекции */
  code: string;
  /** Полное наименование */
  name: string;
  /** Краткое наименование */
  name_short: string;
  /** Адрес */
  address: string;
  /** Телефоны */
  phone: string;
  /** Код ОКПО и режим работы */
  comment: string;
  /** Получатель платежа */
  payment_name: string;
  /** Коды ОКТМО получателя */
  oktmo: string;
  /** ИНН получателя */
  inn: string;
  /** КПП получателя */
  kpp: string;
  /** Банк получателя */
  bank_name: string;
  /** БИК банка получателя */
  bank_bic: string;
  /** Корреспондентский счёт банка получателя */
  bank_correspondent_account: string;
  /** Номер счёта получателя */
  bank_account: string;
  /** Код инспекции, которая осуществляет регистрацию */
  parent_code: string;
  /** Наименование регистрирующей инспекции */
  parent_name: string;
  /** Адрес регистрирующей инспекции */
  parent_address: string;
  /** Телефоны регистрирующей инспекции */
  parent_phone: string;
  /** Режим работы регистрирующей инспекции */
  parent_comment: string;
};

export type SuggestionFtsUnit = {
  /** Код таможни */
  code: string;
  /** Полное наименование */
  name: string;
  /** Краткое наименование */
  name_short: string;
  /** ИНН */
  inn: string;
  /** ОГРН */
  ogrn: string;
  /** Код ОКПО */
  okpo: string;
  /** Код организационно-штатной формы */
  osf: string;
  /** Адрес */
  address: string;
  /** Телефон */
  phone: string;
  /** Факс */
  fax: string;
  /** Адрес эл. почты */
  email: string;
};

export type SuggestionCourt = {
  /** Код суда */
  code: string;
  /** Полное наименование */
  name: string;
  /** ИНН; есть только у судов — юридических лиц */
  inn: string | null;
  /** Код типа суда (MS, RS, VS…) */
  court_type: string;
  /** Наименование типа суда */
  court_type_name: string;
  /** Адрес */
  address: string;
  /** Юридический адрес; есть только у судов — юридических лиц */
  legal_address: string | null;
  /** Сайт */
  website: string | null;
};

export type SuggestionMetro = {
  /** КЛАДР-код города */
  city_kladr_id: string;
  /** ФИАС-код города */
  city_fias_id: string;
  /** Город */
  city: string;
  /** Название станции */
  name: string;
  /** Номер линии */
  line_id: string;
  /** Название линии */
  line_name: string;
  /** Широта */
  geo_lat: number;
  /** Долгота */
  geo_lon: number;
  /** Цвет линии в RGB */
  color: string;
  /** Станция закрыта */
  is_closed: boolean;
};

export type SuggestionCarBrand = {
  /** Идентификатор марки */
  id: string;
  /** Наименование марки */
  name: string;
  /** Наименование марки на русском */
  name_ru: string;
};

export type SuggestionMktu = {
  /** Класс */
  class: string;
  /** Уникальный номер */
  number: string;
  /** Наименование на русском */
  name_ru: string;
  /** Наименование на английском */
  name_en: string;
  /** Наименование на французском */
  name_fr: string;
};

export type SuggestionPostalUnit = {
  /** Почтовый индекс */
  postal_code: string;
  /** Отделение закрыто */
  is_closed: boolean;
  /** Тип отделения */
  type_code: string;
  /** Адрес одной строкой */
  address_str: string;
  /** КЛАДР-код населённого пункта */
  address_kladr_id: string;
  /** Код проверки адреса */
  address_qc: string;
  /** Широта */
  geo_lat: number | null;
  /** Долгота */
  geo_lon: number | null;
  /** Режим работы в понедельник */
  schedule_mon: string | null;
  /** Режим работы во вторник */
  schedule_tue: string | null;
  /** Режим работы в среду */
  schedule_wed: string | null;
  /** Режим работы в четверг */
  schedule_thu: string | null;
  /** Режим работы в пятницу */
  schedule_fri: string | null;
  /** Режим работы в субботу */
  schedule_sat: string | null;
  /** Режим работы в воскресенье */
  schedule_sun: string | null;
};

export type SuggestionMap = {
  NAME: SuggestionName;
  ADDRESS: SuggestionAddress;
  FIAS: SuggestionFias;
  PARTY: SuggestionParty;
  EMAIL: SuggestionEmail;
  BANK: SuggestionBank;
  FMS: SuggestionFms;
  COUNTRY: SuggestionCountry;
  CURRENCY: SuggestionCurrency;
  OKVED2: SuggestionClassifier;
  OKPD2: SuggestionClassifier;
  FNS_UNIT: SuggestionFnsUnit;
  FTS_UNIT: SuggestionFtsUnit;
  COURT: SuggestionCourt;
  METRO: SuggestionMetro;
  CAR_BRAND: SuggestionCarBrand;
  MKTU: SuggestionMktu;
  POSTAL_UNIT: SuggestionPostalUnit;
};

export type SuggestionAny = SuggestionMap[keyof SuggestionMap];

/** Часть адреса для `bounds` и `constraints` */
export type DataComponent = {
  readonly id: string;
  readonly fields: readonly string[];
  readonly forBounds: boolean;
  readonly forLocations: boolean;
  readonly kladrFormat?: { readonly digits: number; readonly zeros?: number };
  /** Поле с ФИАС-кодом этой части */
  readonly fiasType?: string;
};

export type Matcher<T> = (query: string, suggestions: Suggestion<T>[]) => number;

export type ComposeValueOptions = {
  /** Оставить район города, даже если он взят из ОКАТО */
  saveCityDistrict?: boolean;
  excludeCityDistrict?: boolean;
};

export type FormatResultOptions = { unformattableTokens?: string[] | undefined; maxLength?: number };

/**
 * Поведение подсказок конкретного типа (`NAME`, `ADDRESS` и т.д.).
 * Методы с `this: Suggestions` вызываются в контексте экземпляра.
 */
export type SuggestionsType<T> = {
  urlSuffix: string;
  /** Находят индекс подсказки, которую можно выбрать по введённому тексту, или -1 */
  matchers: Matcher<T>[];
  noSuggestionsHint?: string | false;
  /** Подписи полей `suggestion.data` для одинаковых подсказок */
  fieldNames?: Record<string, string>;
  /** Слова, которые не подсвечиваются */
  unformattableTokens?: string[];
  /** Части адреса в порядке от крупной к мелкой; используются для `bounds` и `constraints` */
  dataComponents?: readonly DataComponent[];
  dataComponentsById?: Record<string, DataComponent>;
  /** Определять местоположение клиента и передавать его в запросы */
  geoEnabled?: boolean;
  /** Дозапрашивать полные данные при выборе подсказки */
  enrichmentEnabled?: boolean;
  enrichmentMethod?: "suggest" | "findById";
  enrichmentParams?: Record<string, unknown>;
  getEnrichmentQuery?: (suggestion: Suggestion<T>) => string;
  formatResult?: (
    this: Suggestions<any>,
    value: string,
    currentValue: string,
    suggestion: Suggestion<T>,
    options: FormatResultOptions,
  ) => string;
  formatSelected?: (suggestion: Suggestion<T>) => string | null;
  /** Можно ли считать `suggestion.data` полными данными своего типа */
  isDataComplete?: (this: Suggestions<any>, suggestion: Suggestion<T>) => boolean;
  isQueryRequestable?: (this: Suggestions<any>, query: string) => boolean;
  composeValue?: (data: Partial<T>, options?: ComposeValueOptions) => string;
  /** Значение для поля ввода; `null` — использовать значение по умолчанию */
  getSuggestionValue?: (
    instance: Suggestions<any>,
    options: { suggestion: Suggestion<T>; hasSameValues?: boolean | undefined; hasBeenEnriched?: boolean | undefined },
  ) => string | null;
};

/** Данные подсказки: для известных типов — из `SuggestionMap`, для остальных неизвестны */
export type SuggestionData<T extends string> = Uppercase<T> extends keyof SuggestionMap ? SuggestionMap[Uppercase<T>] : unknown;

/** Объект ответа в духе jqXHR из suggestions-jquery */
export type JqXhr = {
  readyState: number;
  status: number;
  statusText: string;
  responseText: string;
  responseJSON: unknown;
  getResponseHeader: (name: string) => string | null;
  getAllResponseHeaders: () => string;
};

/** Поле, к которому подключаются подсказки */
export type SuggestionsInput = HTMLInputElement | HTMLTextAreaElement;

export type GeoLocation = Record<string, string | number>;

export type ConstraintOptions = {
  label?: string;
  deletable?: boolean;
  locations?: GeoLocation | GeoLocation[];
  /** Устаревшее название `locations` */
  restrictions?: GeoLocation | GeoLocation[];
};

export type Options<T extends string = keyof SuggestionMap> = {
  /** Тип подсказок без учёта регистра: `NAME`, `ADDRESS`, `FIAS`, `PARTY`, `EMAIL`, `BANK`, `FMS` или суффикс URL другого справочника (`country`, `metro`…) */
  type: T;
  /** API-ключ DaData */
  token?: string | null;
  /** Значение заголовка `X-Partner` */
  partner?: string;
  serviceUrl?: string;
  /** Адрес, который заменяет `serviceUrl` + метод + тип для всех запросов */
  url?: string | null;
  requestMode?: "suggest" | "findById";
  /** Дополнительные HTTP-заголовки или функция, которая возвращает их перед каждым запросом */
  headers?: Record<string, string> | (() => Record<string, string>) | null;
  /** Дополнительные параметры тела запроса */
  params?: Record<string, unknown> | ((this: SuggestionsInput, query: string) => Record<string, unknown>);
  /** Имя параметра запроса с введённым текстом */
  paramName?: string;
  count?: number;
  language?: string | null;
  timeout?: number;
  /** Задержка перед запросом после ввода, мс */
  deferRequestBy?: number;
  minChars?: number;
  noCache?: boolean;
  /** Не отправлять запросы, которые начинаются с запроса без результатов */
  preventBadQueries?: boolean;
  /** Дозапрашивать полные данные выбранной подсказки */
  enrichmentEnabled?: boolean;
  /** Для EMAIL: подсказывать по части адреса до `@` */
  suggest_local?: boolean;
  /** `true` — определить местоположение по IP; объект или массив — передать как есть */
  geoLocation?: boolean | GeoLocation | GeoLocation[];
  /** Диапазон частей адреса, например `city-street` */
  bounds?: string | null;
  /** Ограничения поиска или родительское поле (элемент, CSS-селектор или jQuery-коллекция) */
  constraints?: string | HTMLElement | ArrayLike<HTMLElement> | ConstraintOptions | ConstraintOptions[] | null;
  /** Убирать из значения подсказки части, заданные ограничением */
  restrict_value?: boolean;
  /** Подсказка над списком; `false` — не показывать */
  hint?: string | false;
  /** Текст, когда ничего не найдено; `false` — скрыть список */
  noSuggestionsHint?: string | false | null;
  autoSelectFirst?: boolean;
  /**
   * Задержка очистки списка после закрытия, мс. Открытый список получает класс `suggestions-active`,
   * при закрытии класс снимается сразу, а список очищается через `closeDelay` — это позволяет анимировать закрытие
   */
  closeDelay?: number;
  /**
   * @deprecated Не используется: скрытое поле инициализируется, как только станет видимым
   */
  initializeInterval?: number;
  /** Ширина экрана, до которой включается мобильный режим */
  mobileWidth?: number;
  /** В мобильном режиме прокручивать к полю (`true`) или к указанному элементу при фокусе */
  scrollOnFocus?: boolean | HTMLElement | ArrayLike<HTMLElement>;
  /** Рендерить список в `body`, а не рядом с полем */
  floating?: boolean;
  /** CSS-класс выпадающего списка */
  containerClass?: string;
  /** Элементы (или CSS-селектор), клик по которым не закрывает список */
  $helpers?: string | Element | ArrayLike<Element> | null;
  /** Не уводить фокус по Tab, пока открыт список */
  tabDisabled?: boolean;
  triggerSelectOnBlur?: boolean;
  triggerSelectOnEnter?: boolean;
  triggerSelectOnSpace?: boolean;
  formatResult?:
    | ((
        this: Suggestions<T>,
        value: string,
        currentValue: string,
        suggestion: Suggestion<SuggestionData<T>>,
        options: FormatResultOptions,
      ) => string)
    | null;
  formatSelected?: ((this: Suggestions<T>, suggestion: Suggestion<SuggestionData<T>>) => string | null) | null;
  beforeRender?: (this: SuggestionsInput, container: HTMLElement) => void;
  /** Меняет копию подсказки перед отображением в списке; сама подсказка не меняется */
  beforeFormat?:
    ((this: SuggestionsInput, suggestion: Suggestion<SuggestionData<T>>, query: string) => Suggestion<SuggestionData<T>>) | null;
  onSearchStart?: (this: SuggestionsInput, params: Record<string, unknown>) => void | boolean;
  onSearchComplete?: (this: SuggestionsInput, query: string, suggestions: Suggestion<SuggestionData<T>>[] | undefined) => void;
  /**
   * Ошибка запроса. `query` — `null` для запроса статуса.
   * Аргументы `xhr`, `textStatus` и `errorThrown` повторяют `$.ajax().fail()`, `error` — исходная ошибка:
   * `HttpError`, `TypeError` при сетевой ошибке или `DOMException` `"TimeoutError"`
   */
  onSearchError?: (
    this: SuggestionsInput,
    query: string | null,
    xhr: JqXhr,
    textStatus: string,
    errorThrown: string,
    error: unknown,
  ) => void;
  onSuggestionsFetch?:
    ((this: SuggestionsInput, suggestions: Suggestion<SuggestionData<T>>[]) => Suggestion<SuggestionData<T>>[] | void) | null;
  onSelect?: ((this: SuggestionsInput, suggestion: Suggestion<SuggestionData<T>>, changed: boolean) => void) | null;
  onSelectNothing?: ((this: SuggestionsInput, query: string) => void) | null;
  onInvalidateSelection?: ((this: SuggestionsInput, suggestion: Suggestion<SuggestionData<T>>) => void) | null;
};

/** События, которые поле получает от подсказок; аргументы — в `event.detail` */
export type SuggestionsEventMap = {
  "suggestions-select": CustomEvent<[suggestion: Suggestion<unknown>, changed: boolean]>;
  "suggestions-selectnothing": CustomEvent<[query: string]>;
  "suggestions-invalidateselection": CustomEvent<[suggestion: Suggestion<unknown> | null]>;
  "suggestions-fixdata": CustomEvent<[suggestion: Suggestion<unknown>] | null>;
  "suggestions-set": CustomEvent<null>;
  "suggestions-clear": CustomEvent<null>;
  "suggestions-dispose": CustomEvent<null>;
};

declare global {
  // Declaration merging requires an interface
  // eslint-disable-next-line @typescript-eslint/no-empty-object-type
  interface HTMLElementEventMap extends SuggestionsEventMap {}
}
