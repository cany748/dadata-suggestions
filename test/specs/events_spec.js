import helpers from "../helpers";
import { Suggestions } from "@/suggestions";

describe("Element events", function () {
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
    });

    helpers.returnGoodStatus(server);
  });

  afterEach(function () {
    instance.dispose();
    input.remove();
    server.restore();
  });

  it("`suggestions-select` should be triggered", async () => {
    const suggestion = { value: "A", data: "B" };
    let eventArgs;

    input.addEventListener("suggestions-select", function (e) {
      eventArgs = e.detail;
    });

    input.value = "A";
    instance.onValueChange();
    server.respond(helpers.responseFor([suggestion]));
    await expect.poll(() => instance.visible).toBe(true);
    await instance.select(0);

    expect(eventArgs).toEqual([helpers.appendUnrestrictedValue(suggestion), true]);
  });

  it("`suggestions-selectnothing` should be triggered", function () {
    let eventArgs;

    input.addEventListener("suggestions-selectnothing", function (e) {
      eventArgs = e.detail;
    });

    instance.selectedIndex = -1;

    input.value = "A";
    instance.onValueChange();
    helpers.hitEnter(input);

    expect(eventArgs).toEqual(["A"]);
  });

  it("`suggestions-invalidateselection` should be triggered", async () => {
    const suggestion = { value: "A", data: "B" };
    let eventArgs;

    input.addEventListener("suggestions-invalidateselection", function (e) {
      eventArgs = e.detail;
    });

    input.value = "A";
    instance.onValueChange();
    server.respond(helpers.responseFor([suggestion]));
    await expect.poll(() => instance.visible).toBe(true);
    await instance.select(0);

    input.value = "Aaaa";
    instance.onValueChange();
    helpers.hitEnter(input);

    expect(eventArgs).toEqual([helpers.appendUnrestrictedValue(suggestion)]);
  });

  it("`suggestions-dispose` should be triggered", function () {
    const parentInput = document.createElement("input");
    document.body.append(parentInput);
    const parentInstance = new Suggestions(parentInput, {
      type: "ADDRESS",
      serviceUrl,
      geoLocation: false,
    });

    spyOn(instance, "onParentDispose");

    instance.setOptions({
      constraints: parentInput,
    });

    parentInstance.dispose();
    parentInput.remove();

    expect(instance.onParentDispose).toHaveBeenCalled();
  });

  it("`suggestions-set` should be triggered", function () {
    let triggered = false;
    input.addEventListener("suggestions-set", () => {
      triggered = true;
    });

    instance.setSuggestion({
      value: "somethind",
      data: {},
    });

    expect(triggered).toBe(true);
  });

  it("`suggestions-fixdata` should be triggered", async () => {
    let triggered = false;
    input.addEventListener("suggestions-fixdata", () => {
      triggered = true;
    });

    input.value = "г Москва";
    instance.fixData();

    server.respond("GET", /address/, [
      200,
      { "Content-type": "application/json" },
      JSON.stringify([
        {
          value: "г Москва",
          data: {},
        },
      ]),
    ]);

    await expect.poll(() => triggered).toBe(true);
  });
});

describe("Input value tracking", () => {
  let input, instance, server;
  const suggestRequests = () => server.requests.filter((request) => request.url.includes("/suggest/"));
  const type = (value) => {
    input.value = value;
    input.dispatchEvent(new Event("input"));
  };

  beforeEach(() => {
    Suggestions.resetTokens();
    server = helpers.createServer();
    input = document.createElement("input");
    document.body.append(input);
    instance = new Suggestions(input, { serviceUrl: "/some/url", type: "NAME", deferRequestBy: 0, noCache: true });
    helpers.returnGoodStatus(server);
  });

  afterEach(() => {
    instance.dispose();
    input.remove();
    server.restore();
  });

  it("Should ignore input event with the same value", () => {
    type("A");
    type("A");
    expect(suggestRequests()).toHaveLength(1);

    type("AB");
    expect(suggestRequests()).toHaveLength(2);
  });

  it("Should take value changed without events into account on focus", async () => {
    type("A");
    input.value = "";
    input.focus();
    await expect.poll(() => instance.currentValue).toEqual("");

    type("A");

    expect(suggestRequests()).toHaveLength(2);
  });

  it("Should not trigger `onSelect` when selecting suggestion that is already set", async () => {
    const onSelect = vi.fn();
    const suggestion = { value: "Some value", unrestricted_value: "Some value", data: {} };
    instance.setOptions({ onSelect });
    type("S");
    suggestRequests()[0].respond(...helpers.responseFor([suggestion]));
    await expect.poll(() => instance.suggestions).toHaveLength(1);

    instance.setSuggestion(suggestion);
    await instance.select(0);

    expect(onSelect).not.toHaveBeenCalled();
  });
});

describe("Errors in callbacks", () => {
  it("Should report error thrown while rendering fetched suggestions", async () => {
    const reportError = vi.spyOn(globalThis, "reportError").mockImplementation(() => {});
    Suggestions.resetTokens();
    const server = helpers.createServer();
    const input = document.createElement("input");
    document.body.append(input);
    const error = new Error("formatResult failed");
    const instance = new Suggestions(input, {
      serviceUrl: "/some/url",
      type: "country",
      deferRequestBy: 0,
      formatResult: () => {
        throw error;
      },
    });
    helpers.returnGoodStatus(server);

    input.value = "A";
    input.dispatchEvent(new Event("input"));
    server.respond(helpers.responseFor([{ value: "Albania", data: {} }]));

    await expect.poll(() => reportError.mock.calls).toEqual([[error]]);
    await expect(instance.selectCurrentValue()).resolves.toBe(-1);
    instance.dispose();
    input.remove();
    server.restore();
    reportError.mockRestore();
  });
});

describe("Dispose", () => {
  let input, server, parentInput, parentInstance;
  const serviceUrl = "/some/url";

  beforeEach(() => {
    Suggestions.resetTokens();
    server = helpers.createServer();
    input = document.createElement("input");
    parentInput = document.createElement("input");
    document.body.append(input, parentInput);
    parentInstance = new Suggestions(parentInput, { serviceUrl, type: "ADDRESS", geoLocation: false });
  });

  afterEach(() => {
    parentInstance.dispose();
    parentInput.remove();
    input.remove();
    server.restore();
  });

  it("Should stop sending requests on input after dispose", () => {
    const instance = new Suggestions(input, { serviceUrl, type: "country", deferRequestBy: 0 });
    helpers.returnGoodStatus(server);
    instance.dispose();

    input.value = "A";
    input.dispatchEvent(new Event("input"));

    expect(server.requests.filter((request) => request.url.includes("/suggest/"))).toHaveLength(0);
  });

  it("Should stop listening to parent after dispose", () => {
    const instance = new Suggestions(input, { serviceUrl, type: "ADDRESS", geoLocation: false, constraints: parentInput });
    instance.dispose();
    input.value = "Value";

    parentInstance.clear();

    expect(input.value).toEqual("Value");
  });

  it("Should stop listening to previous parent after constraints are removed", () => {
    const instance = new Suggestions(input, { serviceUrl, type: "ADDRESS", geoLocation: false, constraints: parentInput });
    instance.setOptions({ constraints: null });
    input.value = "Value";

    parentInstance.clear();

    expect(input.value).toEqual("Value");
    instance.dispose();
  });
});
