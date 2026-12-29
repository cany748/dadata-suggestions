# Changelog

## 1.0.0

Версия совместима с suggestions-jquery: те же опции, методы, колбэки и события.

### Ломающие изменения относительно 0.4.0

- `onSearchError(query, xhr, textStatus, errorThrown, error)`: аргументы в формате `$.ajax().fail()`, исходная ошибка — пятым аргументом.
- Геолокация (`geoLocation`) включена по умолчанию.
- Для `EMAIL` подсказки запрашиваются и до ввода `@` (`suggest_local: true`).
- Тип подсказок определяется без учёта регистра: `type: "address"` — то же, что `ADDRESS`.
- Скрытое поле инициализируется, когда станет видимым или при взаимодействии с ним.
- Внутренние методы и поля класса не попадают в декларации типов.

### Возвращено из suggestions-jquery

- Синхронные колбэки и события, если подсказки уже загружены.
- Распознавание программных событий клавиатуры по `keyCode`/`which`.
- Методы `disable()`, `enable()`, `isUnavailable()`, `isInitialized()`, `getGeoLocation()`, `removeConstraint()`.
- `Suggestions.version`, `Suggestions.defaultOptions`, заголовок `X-Version`.
- Мобильный режим и опция `scrollOnFocus`.
- Опции `$helpers`, `containerClass`, `initializeInterval`.
- Тип подсказок `FIAS`. В отличие от suggestions-jquery, в составленном адресе остаются тип корпуса и строение.
- Промо-блок для бесплатного тарифа.
- jQuery-плагин `$.fn.suggestions` (`@cany748/dadata-suggestions/jquery`), родитель в `constraints` в виде jQuery-коллекции.

### Новое

- Бандл `dadata-suggestions.iife.js` для подключения без сборщика.
- `headers` в виде функции, `beforeFormat`, `closeDelay` и класс `suggestions-active` у открытого списка.
- Поддержка `<textarea>` и полей внутри Shadow DOM.
- Геттеры `getSelection()`, `getSelectedIndex()`, `getOptions()`, `getInput()`, `getCurrentValue()`.
- Функции `getLocation()` и `getBoundedValue()`.
- Роли и атрибуты WAI-ARIA, объявление количества подсказок для скринридеров.
- Типы событий `suggestions-*` в `HTMLElementEventMap`.
- Типы данных справочников: страны, валюты, ОКВЭД 2, ОКПД 2, налоговые инспекции, таможни, суды, метро, марки автомобилей, МКТУ, почтовые отделения.
- CSS-переменные для оформления.
- Размер кэшей ограничен.

### Исправления

- Декларации типов собираются без ошибки `TS2882`.
- `setOptions({ geoLocation: false })` убирает местоположение из запросов, а поздний ответ по IP не заменяет явно заданное значение.
- Статус подсказки экранируется в HTML.

## 0.4.0

### Ломающие изменения

- `onSearchError(query, error)` вместо `onSearchError(query, xhr, textStatus, errorThrown)`. `error` — `HttpError` (с полем `response`, экспортируется из пакета), `TypeError` при сетевой ошибке или `DOMException` `"TimeoutError"`.
- Колбэки и события после ответа сервера и выбора подсказки вызываются асинхронно, даже при ответе из кэша.
- `select()` возвращает `Promise<void>`, `selectCurrentValue()` — промис с индексом выбранной подсказки или `-1`, `getSuggestions()` — промис с подсказками или `undefined`.
- Клавиши определяются по `KeyboardEvent.key`.
- `setOptions({ option: undefined })` сбрасывает опцию, а не игнорирует её.
- `setSuggestion()` копирует подсказку через `structuredClone`: функции и DOM-узлы в `data` вызывают исключение.
- Тип `Options` переписан: колбэки типизированы с `this` и аргументами, `hint` принимает строку или `false`, параметр типа — `T extends string`.

### Исправления

- `dispose()` и смена `constraints` снимают обработчики и отписывают поле от родителя.
- Определённое местоположение сразу попадает в запросы после `setOptions` и в новые экземпляры.
- Уход из поля во время обогащения больше не обрывает обогащение.
- Ответ сервера с пустым телом не приводит к необработанной ошибке.
