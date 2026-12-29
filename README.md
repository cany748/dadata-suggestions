# dadata-suggestions

Подсказки [DaData](https://dadata.ru/suggestions/) для адресов, организаций, банков, ФИО, email и других справочников. Это замена [suggestions-jquery](https://github.com/hflabs/suggestions-jquery) без зависимости от jQuery, с теми же опциями, методами, колбэками и событиями.

- Работает без jQuery, а с jQuery — как `$.fn.suggestions`.
- Подключается через сборщик (ESM) или тегом `<script>` без сборки.
- Типы TypeScript для опций, колбэков, событий и данных подсказок всех справочников.
- Доступность: роли и атрибуты WAI-ARIA для комбобокса, объявления для скринридеров.
- Нужны Chrome/Edge 98+, Firefox 97+, Safari 15.4+.

## Содержание

- [Установка](#установка)
- [Использование](#использование)
- [Опции](#опции)
- [Колбэки](#колбэки)
- [События](#события)
- [Методы](#методы)
- [Вспомогательные функции](#вспомогательные-функции)
- [Гранулярные подсказки](#гранулярные-подсказки)
- [TypeScript](#typescript)
- [Оформление](#оформление)
- [Доступность](#доступность)
- [Переход с suggestions-jquery](#переход-с-suggestions-jquery)

## Установка

```bash
npm install @cany748/dadata-suggestions
```

Без сборщика подключите стили и скрипт с CDN:

```html
<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/@cany748/dadata-suggestions@1/dist/dadata-suggestions.css" />
<script src="https://cdn.jsdelivr.net/npm/@cany748/dadata-suggestions@1/dist/dadata-suggestions.iife.js"></script>
```

Скрипт создаёт глобальную переменную `DadataSuggestions`. Если jQuery подключён раньше, скрипт сразу регистрирует `$.fn.suggestions` и `$.Suggestions`.

## Использование

### ES-модули

```js
import { Suggestions } from "@cany748/dadata-suggestions";
import "@cany748/dadata-suggestions/style.css";

const input = document.querySelector("#address");
const suggestions = new Suggestions(input, {
  token: "ВАШ_API_КЛЮЧ",
  type: "ADDRESS",
  onSelect(suggestion) {
    console.log(suggestion.data.postal_code);
  },
});
```

Экземпляр хранится в свойстве `input.suggestions`.

### jQuery

```js
import $ from "jquery";
import { installJQueryPlugin } from "@cany748/dadata-suggestions/jquery";
import "@cany748/dadata-suggestions/style.css";

installJQueryPlugin($);

$("#address").suggestions({
  token: "ВАШ_API_КЛЮЧ",
  type: "ADDRESS",
  onSelect(suggestion) {
    console.log(suggestion);
  },
});

$("#address").suggestions(); // экземпляр
$("#address").suggestions("clear"); // вызов метода
$("#address").on("suggestions-select", (e, suggestion, changed) => {});
```

### Тег `<script>`

```html
<input id="address" />
<script>
  new DadataSuggestions.Suggestions(document.getElementById("address"), {
    token: "ВАШ_API_КЛЮЧ",
    type: "ADDRESS",
  });
</script>
```

## Опции

Обязательна только опция `type`. Значения по умолчанию можно поменять для всех новых экземпляров через `Suggestions.defaultOptions`.

### Основные

| Опция               | Тип                             | По умолчанию | Описание                                                                                                                                                                                                                                                  |
| ------------------- | ------------------------------- | ------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `type`              | `string`                        | —            | Тип подсказок без учёта регистра: `NAME`, `ADDRESS`, `FIAS`, `PARTY`, `EMAIL`, `BANK`, `FMS` или суффикс URL другого справочника (`country`, `currency`, `okved2`, `okpd2`, `fns_unit`, `fts_unit`, `court`, `metro`, `car_brand`, `mktu`, `postal_unit`) |
| `token`             | `string`                        | —            | API-ключ DaData                                                                                                                                                                                                                                           |
| `count`             | `number`                        | `5`          | Количество подсказок                                                                                                                                                                                                                                      |
| `minChars`          | `number`                        | `1`          | Минимальная длина запроса                                                                                                                                                                                                                                 |
| `deferRequestBy`    | `number`                        | `100`        | Задержка перед запросом после ввода, мс                                                                                                                                                                                                                   |
| `params`            | `object \| (query) => object`   | `{}`         | Дополнительные параметры запроса                                                                                                                                                                                                                          |
| `language`          | `string`                        | —            | Язык подсказок (`ru`, `en`)                                                                                                                                                                                                                               |
| `enrichmentEnabled` | `boolean`                       | `true`       | Дозапрашивать полные данные выбранной подсказки                                                                                                                                                                                                           |
| `geoLocation`       | `boolean \| object \| object[]` | `true`       | Приоритет подсказок по местоположению: `true` — определить по IP, объект или массив — передать как есть                                                                                                                                                   |
| `suggest_local`     | `boolean`                       | `true`       | Для `EMAIL`: подсказывать по части адреса до `@`                                                                                                                                                                                                          |
| `requestMode`       | `"suggest" \| "findById"`       | `"suggest"`  | `findById` ищет по идентификатору и выбирает первую подсказку без участия пользователя                                                                                                                                                                    |

### Запросы

| Опция               | Тип                      | По умолчанию                                           | Описание                                                                 |
| ------------------- | ------------------------ | ------------------------------------------------------ | ------------------------------------------------------------------------ |
| `serviceUrl`        | `string`                 | `https://suggestions.dadata.ru/suggestions/api/4_1/rs` | Базовый адрес API                                                        |
| `url`               | `string`                 | —                                                      | Адрес, который заменяет `serviceUrl` с методом и типом для всех запросов |
| `headers`           | `object \| () => object` | —                                                      | Дополнительные HTTP-заголовки; функция вызывается перед каждым запросом  |
| `partner`           | `string`                 | —                                                      | Значение заголовка `X-Partner`                                           |
| `paramName`         | `string`                 | `"query"`                                              | Имя параметра с введённым текстом                                        |
| `timeout`           | `number`                 | `3000`                                                 | Таймаут запроса, мс                                                      |
| `noCache`           | `boolean`                | `false`                                                | Не кэшировать ответы                                                     |
| `preventBadQueries` | `boolean`                | `false`                                                | Не отправлять запросы, которые начинаются с запроса без результатов      |

### Адреса

| Опция            | Тип                                       | По умолчанию | Описание                                                                                                      |
| ---------------- | ----------------------------------------- | ------------ | ------------------------------------------------------------------------------------------------------------- |
| `bounds`         | `string`                                  | —            | Диапазон частей адреса, например `city-street`                                                                |
| `constraints`    | `object \| object[] \| Element \| string` | —            | Ограничения поиска (`{ locations, label }`) или родительское поле: элемент, CSS-селектор или jQuery-коллекция |
| `restrict_value` | `boolean`                                 | `false`      | Убирать из значения части адреса, заданные ограничением                                                       |

### Интерфейс

| Опция                  | Тип                              | По умолчанию                             | Описание                                                                  |
| ---------------------- | -------------------------------- | ---------------------------------------- | ------------------------------------------------------------------------- |
| `hint`                 | `string \| false`                | `"Выберите вариант или продолжите ввод"` | Подсказка над списком, HTML                                               |
| `noSuggestionsHint`    | `string \| false`                | зависит от типа                          | Текст, когда ничего не найдено, HTML; `false` — скрыть список             |
| `autoSelectFirst`      | `boolean`                        | `false`                                  | Выделять первую подсказку                                                 |
| `triggerSelectOnBlur`  | `boolean`                        | `true`                                   | Выбирать подходящую подсказку при потере фокуса                           |
| `triggerSelectOnEnter` | `boolean`                        | `true`                                   | Выбирать подходящую подсказку по Enter                                    |
| `triggerSelectOnSpace` | `boolean`                        | `false`                                  | Выбирать подходящую подсказку по пробелу                                  |
| `tabDisabled`          | `boolean`                        | `false`                                  | Не уводить фокус по Tab, пока открыт список                               |
| `floating`             | `boolean`                        | `false`                                  | Добавлять список в `body`, а не рядом с полем                             |
| `containerClass`       | `string`                         | `"suggestions-suggestions"`              | CSS-класс списка                                                          |
| `mobileWidth`          | `number`                         | `600`                                    | Ширина экрана, до которой включается мобильный режим                      |
| `scrollOnFocus`        | `boolean \| Element`             | `false`                                  | В мобильном режиме прокручивать к полю или к элементу при фокусе          |
| `closeDelay`           | `number`                         | `0`                                      | Задержка очистки списка после закрытия, мс; см. [Оформление](#оформление) |
| `$helpers`             | `Element \| Element[] \| string` | —                                        | Элементы, клик по которым не закрывает список                             |
| `initializeInterval`   | `number`                         | `100`                                    | Не используется, оставлена для совместимости                              |

## Колбэки

Все колбэки вызываются с `this`, равным полю ввода.

| Колбэк                  | Аргументы                                            | Описание                                                   |
| ----------------------- | ---------------------------------------------------- | ---------------------------------------------------------- |
| `onSearchStart`         | `(params)`                                           | Перед запросом; `false` отменяет запрос                    |
| `onSearchComplete`      | `(query, suggestions)`                               | Ответ получен                                              |
| `onSearchError`         | `(query, xhr, textStatus, errorThrown, error)`       | Ошибка запроса; см. ниже                                   |
| `onSuggestionsFetch`    | `(suggestions)`                                      | Можно изменить или заменить список подсказок               |
| `onSelect`              | `(suggestion, changed)`                              | Выбрана подсказка; `changed` — изменилось ли значение поля |
| `onSelectNothing`       | `(query)`                                            | Подходящей подсказки нет                                   |
| `onInvalidateSelection` | `(suggestion)`                                       | Выбранное значение изменено                                |
| `beforeRender`          | `(container)`                                        | Перед показом списка                                       |
| `beforeFormat`          | `(suggestion, query) => suggestion`                  | Меняет копию подсказки перед отображением                  |
| `formatResult`          | `(value, currentValue, suggestion, options) => html` | Разметка подсказки в списке                                |
| `formatSelected`        | `(suggestion) => string`                             | Значение, которое подставляется в поле                     |

`onSearchError` получает аргументы в формате `$.ajax().fail()`. `xhr` — объект с полями `status`, `statusText`, `responseText`, `responseJSON` и методами `getResponseHeader()`, `getAllResponseHeaders()`. `textStatus` — `"error"` или `"timeout"`. Пятый аргумент `error` — исходная ошибка: `HttpError` (экспортируется из пакета), `TypeError` при сетевой ошибке или `DOMException` `"TimeoutError"`. Для ошибки запроса статуса `query` равен `null`.

Если подсказки уже загружены, колбэки при выборе срабатывают синхронно, как в suggestions-jquery.

## События

События всплывают от поля ввода. Аргументы лежат в `event.detail` в виде массива; обработчики jQuery получают их отдельными аргументами после события.

| Событие                           | `detail`                                          |
| --------------------------------- | ------------------------------------------------- |
| `suggestions-select`              | `[suggestion, changed]`                           |
| `suggestions-selectnothing`       | `[query]`                                         |
| `suggestions-invalidateselection` | `[suggestion]`                                    |
| `suggestions-fixdata`             | `[suggestion]` или `null`, если ничего не найдено |
| `suggestions-set`                 | —                                                 |
| `suggestions-clear`               | —                                                 |
| `suggestions-dispose`             | —                                                 |

```js
input.addEventListener("suggestions-select", (event) => {
  const [suggestion, changed] = event.detail;
});
```

## Методы

| Метод                                                                                     | Описание                                                                                                    |
| ----------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------- |
| `setOptions(options)`                                                                     | Меняет опции                                                                                                |
| `clear()`                                                                                 | Очищает поле, кэш и выбранную подсказку                                                                     |
| `clearCache()`                                                                            | Очищает кэш                                                                                                 |
| `update()`                                                                                | Запрашивает подсказки для текущего значения; ничего не делает, если подсказки отключены или поле ещё скрыто |
| `setSuggestion(suggestion)`                                                               | Подставляет подсказку без запроса                                                                           |
| `fixData()`                                                                               | Находит подсказку для текущего значения и выбирает её                                                       |
| `hide()`                                                                                  | Скрывает список                                                                                             |
| `disable()` / `enable()`                                                                  | Отключает и включает подсказки                                                                              |
| `isUnavailable()`                                                                         | Отключены ли подсказки; `true` и для скрытого поля, которое ещё не инициализировано                         |
| `isInitialized()`                                                                         | Инициализировано ли скрытое поле                                                                            |
| `dispose()`                                                                               | Удаляет подсказки с поля                                                                                    |
| `select(index)`                                                                           | Выбирает подсказку по индексу, возвращает `Promise`                                                         |
| `selectCurrentValue()`                                                                    | Выбирает подсказку, подходящую к значению; `Promise` с индексом или `-1`                                    |
| `getSuggestions(query)`                                                                   | `Promise` с подсказками для запроса                                                                         |
| `getGeoLocation()`                                                                        | `Promise` с местоположением, которое передаётся в запросы                                                   |
| `removeConstraint(id)`                                                                    | Удаляет ограничение                                                                                         |
| `getSelection()`, `getSelectedIndex()`, `getOptions()`, `getInput()`, `getCurrentValue()` | Текущее состояние                                                                                           |

Свойства `selection`, `suggestions`, `currentValue`, `options`, `visible`, `selectedIndex` доступны для чтения, как в suggestions-jquery.

Статические члены класса: `Suggestions.version`, `Suggestions.defaultOptions`, `Suggestions.resetTokens()`, `Suggestions.resetLocation()`.

Скрытое поле (например, в закрытой вкладке) инициализируется, когда станет видимым или когда пользователь с ним взаимодействует.

## Вспомогательные функции

```js
import { getBoundedValue, getLocation } from "@cany748/dadata-suggestions";

// Местоположение по IP: подсказка с адресом или null
const location = await getLocation({ token: "ВАШ_API_КЛЮЧ" });

// Значение адреса в пределах bounds
getBoundedValue({ suggestion, bounds: "city-street" }); // "г Москва, ул Тверская"
```

## Гранулярные подсказки

Адрес можно вводить по частям в нескольких полях. Каждое поле ограничивается диапазоном `bounds`, а родительское поле передаётся в `constraints`:

```js
const region = new Suggestions(regionInput, { token, type: "ADDRESS", bounds: "region-area" });
const city = new Suggestions(cityInput, { token, type: "ADDRESS", bounds: "city-settlement", constraints: regionInput });
const street = new Suggestions(streetInput, { token, type: "ADDRESS", bounds: "street", constraints: cityInput });
```

Дочернее поле ищет в пределах выбранного родителя, очищается при его изменении и заполняет пустых родителей при выборе.

## TypeScript

Тип данных подсказки выводится из опции `type`:

```ts
new Suggestions(input, {
  type: "PARTY",
  onSelect(suggestion) {
    suggestion.data.inn; // string
  },
});
```

Типы данных экспортируются: `SuggestionAddress`, `SuggestionParty`, `SuggestionBank`, `SuggestionName`, `SuggestionEmail`, `SuggestionFms`, `SuggestionFias`, `SuggestionCountry`, `SuggestionMetro` и другие. События `suggestions-*` типизированы в `HTMLElementEventMap`.

## Оформление

Цвета и отступы задаются CSS-переменными, их можно переопределить на любом родителе:

```css
.my-form {
  --suggestions-background: #1e1e1e;
  --suggestions-border-color: #444;
  --suggestions-highlight-color: #4ea1ff;
  --suggestions-secondary-color: #999;
  --suggestions-hover-background: #2a2a2a;
  --suggestions-selected-background: #333;
}
```

Остальные переменные: `--suggestions-z-index`, `--suggestions-padding`, `--suggestions-label-background`, `--suggestions-mobile-divider-color`, `--suggestions-strikethrough-color`.

Открытый список получает класс `suggestions-active`. При закрытии класс снимается сразу, а список очищается через `closeDelay` мс, поэтому закрытие можно анимировать:

```css
.suggestions-suggestions {
  opacity: 0;
  transition: opacity 0.2s;
}
.suggestions-suggestions.suggestions-active {
  opacity: 1;
}
```

В мобильном режиме у списка есть класс `suggestions-mobile`.

## Доступность

Поле получает `role="combobox"`, `aria-expanded`, `aria-controls` и `aria-activedescendant`, список — `role="listbox"`, подсказки — `role="option"`. Количество найденных подсказок объявляется скринридерам.

## Переход с suggestions-jquery

Замените подключение плагина на `installJQueryPlugin($)` или на скрипт `dadata-suggestions.iife.js` — остальной код продолжит работать. Отличия:

- Методы возвращают `Promise` вместо `$.Deferred`.
- Без jQuery `beforeRender` получает элемент, а не jQuery-коллекцию, а аргументы событий лежат в `event.detail`.
- `$(input).data("suggestions")` и события, вызванные через `$(input).trigger("input")`, работают только для полей, созданных через `$(input).suggestions({...})`, но не через `new $.Suggestions(...)`.
- Для `FIAS` в значении, составленном из частей адреса, остаются тип корпуса и строение.
- Работа без CORS (IE 8–9) не поддерживается.
- Добавлены опции `headers` в виде функции, `beforeFormat`, `closeDelay`, тип FIAS и типы других справочников, поддержка `<textarea>` и Shadow DOM.

## Лицензия

MIT. Основано на [suggestions-jquery](https://github.com/hflabs/suggestions-jquery) от HFLabs.
