import helpers from "../helpers";
import { Suggestions } from "@/suggestions";

describe("Select on Space", function () {
  let input, instance, server;
  const serviceUrl = "/some/url";

  beforeEach(function () {
    Suggestions.resetTokens();

    server = helpers.createServer();

    input = document.createElement("input");
    document.body.append(input);
    instance = new Suggestions(input, {
      serviceUrl,
      type: "NAME",
      deferRequestBy: 0,
      triggerSelectOnSpace: true,
    });

    helpers.returnGoodStatus(server);
  });

  afterEach(function () {
    instance.dispose();
    input.remove();
    server.restore();
  });

  it("Should trigger when suggestion is selected", async () => {
    const suggestions = [{ value: "Jamaica", data: "J" }];
    const options = {
      onSelect() {},
    };
    spyOn(options, "onSelect");

    instance.setOptions(options);

    input.value = "Jam";
    instance.onValueChange();
    server.respond(helpers.responseFor(suggestions));
    await expect.poll(() => instance.visible).toBe(true);

    instance.selectedIndex = 0;

    helpers.keydown(input, " ");

    await expect.poll(() => options.onSelect.calls.count()).toEqual(1);
    expect(options.onSelect).toHaveBeenCalledWith(helpers.appendUnrestrictedValue(suggestions[0]), true);
  });

  it("Should trigger when nothing is selected but there is exact match", async () => {
    const suggestions = [{ value: "Jamaica", data: "J" }];
    const options = {
      onSelect() {},
    };
    spyOn(options, "onSelect");

    instance.setOptions(options);
    instance.selectedIndex = -1;

    input.value = "Jamaica";
    instance.onValueChange();
    server.respond(helpers.responseFor(suggestions));
    await expect.poll(() => instance.visible).toBe(true);

    helpers.keydown(input, " ");

    await expect.poll(() => options.onSelect.calls.count()).toEqual(1);
    expect(options.onSelect).toHaveBeenCalledWith(helpers.appendUnrestrictedValue(suggestions[0]), true);
  });

  it("Should NOT trigger when triggerSelectOnSpace = false", async () => {
    const suggestions = [{ value: "Jamaica", data: "J" }];
    const options = {
      triggerSelectOnSpace: false,
      onSelect() {},
    };
    spyOn(options, "onSelect");

    instance.setOptions(options);

    input.value = "Jam";
    instance.onValueChange();
    server.respond(helpers.responseFor(suggestions));
    await expect.poll(() => instance.visible).toBe(true);

    instance.selectedIndex = 0;
    helpers.keydown(input, " ");

    expect(options.onSelect).not.toHaveBeenCalled();
  });

  it("Should keep SPACE if selecting has been caused by space", async () => {
    const suggestions = [
      {
        value: "name",
        data: { name: "name" },
      },
      {
        value: "name surname",
        data: { name: "name", surname: "surname" },
      },
    ];
    const options = { onSelect: () => {} };

    spyOn(options, "onSelect");
    instance.setOptions(options);

    input.value = "name";
    instance.onValueChange();
    server.respond(helpers.responseFor(suggestions));
    await expect.poll(() => instance.visible).toBe(true);

    instance.selectedIndex = 0;
    helpers.keydown(input, " ");

    await expect.poll(() => options.onSelect.calls.count()).toEqual(1);
    expect(input.value).toEqual("name ");
  });

  describe("after selecting incomplete suggestion", () => {
    const suggestions = [
      { value: "name", data: { name: "name" } },
      { value: "name surname", data: { name: "name", surname: "surname" } },
    ];
    const lastRequest = () => server.requests.at(-1);

    beforeEach(async () => {
      input.value = "name";
      instance.onValueChange();
      server.respond(helpers.responseFor(suggestions));
      await expect.poll(() => instance.visible).toBe(true);
      instance.selectedIndex = 0;
      helpers.keydown(input, " ");
      await expect.poll(() => JSON.parse(lastRequest().requestBody).query).toEqual("name ");
    });

    it("Should show new suggestions", async () => {
      lastRequest().respond(...helpers.responseFor(suggestions));

      await expect.poll(() => instance.suggestions[1]?.value).toEqual("name surname");
      expect(instance.visible).toBe(true);
      expect(input.value).toEqual("name ");
    });

    it("Should hide suggestions when nothing found", async () => {
      lastRequest().respond(...helpers.responseFor([]));

      await expect.poll(() => instance.suggestions).toEqual([]);
      expect(instance.visible).toBe(false);
      expect(input.value).toEqual("name ");
    });

    it("Should hide suggestions when the only suggestion is the selected one", async () => {
      lastRequest().respond(...helpers.responseFor([suggestions[0]]));

      await expect.poll(() => instance.suggestions).toHaveLength(1);
      expect(instance.visible).toBe(false);
      expect(input.value).toEqual("name ");
    });
  });
});

describe("Select on Space for address", () => {
  let input, instance, server;

  beforeEach(() => {
    Suggestions.resetTokens();
    server = helpers.createServer();
    input = document.createElement("input");
    document.body.append(input);
    instance = new Suggestions(input, {
      serviceUrl: "/some/url",
      type: "ADDRESS",
      geoLocation: false,
      deferRequestBy: 0,
      triggerSelectOnSpace: true,
    });
    helpers.returnGoodStatus(server);
  });

  afterEach(() => {
    instance.dispose();
    input.remove();
    server.restore();
  });

  it("Should not enrich a suggestion when selected by SPACE", async () => {
    const onSelect = vi.fn();
    instance.setOptions({ onSelect });
    input.value = "Р";
    instance.onValueChange();
    server.respond(helpers.responseFor([{ value: "г Москва", data: { city: "Москва" } }]));
    await expect.poll(() => instance.visible).toBe(true);
    server.requests.length = 0;
    instance.selectedIndex = 0;

    helpers.keydown(input, " ");

    await expect.poll(() => onSelect).toHaveBeenCalled();
    const enrichRequests = server.requests.filter((request) => JSON.parse(request.requestBody ?? "{}").count === 1);
    expect(enrichRequests).toHaveLength(0);
  });
});

describe("Select on Space with keyboard", () => {
  let input, instance, server;
  const serviceUrl = "/some/url";
  const suggestions = [
    { value: "Afghanistan", data: "Af" },
    { value: "Albania", data: "Al" },
    { value: "Andorra", data: "An" },
  ];

  const keydown = (key) => {
    const event = new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true });
    input.dispatchEvent(event);
    return event;
  };
  const type = (value) => {
    input.value = value;
    input.dispatchEvent(new Event("input"));
  };
  const suggestRequests = () => server.requests.filter((request) => request.url.includes("/suggest/"));
  const queryOf = (request) => JSON.parse(request.requestBody).query;

  const showSuggestions = async (options) => {
    instance = new Suggestions(input, { serviceUrl, type: "country", deferRequestBy: 0, ...options });
    helpers.returnGoodStatus(server);
    type("A");
    suggestRequests()[0].respond(...helpers.responseFor(suggestions));
    await expect.poll(() => instance.visible).toBe(true);
  };

  beforeEach(() => {
    Suggestions.resetTokens();
    server = helpers.createServer();
    input = document.createElement("input");
    document.body.append(input);
  });

  afterEach(() => {
    instance.dispose();
    input.remove();
    server.restore();
  });

  describe("SPACE with `triggerSelectOnSpace`", () => {
    it("Should insert space and search further if nothing matched", async () => {
      const onSelect = vi.fn();
      await showSuggestions({ triggerSelectOnSpace: true, onSelect });

      keydown(" ");

      await expect.poll(() => input.value).toEqual("A ");
      expect(suggestRequests().map(queryOf)).toEqual(["A", "A "]);
      expect(onSelect).not.toHaveBeenCalled();
    });

    it("Should not intercept space typed in the middle of the value", async () => {
      await showSuggestions({ triggerSelectOnSpace: true });
      keydown("ArrowDown");
      input.setSelectionRange(0, 0);

      expect(keydown(" ").defaultPrevented).toBe(false);
    });
  });
});
