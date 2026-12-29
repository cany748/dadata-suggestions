import $ from "jquery";
import helpers from "../helpers";
import { Suggestions } from "@/suggestions";
import { installJQueryPlugin } from "@/jquery";

describe("jQuery plugin", () => {
  let input, $input, server;
  const serviceUrl = "/some/url";
  const countries = [
    { value: "Afghanistan", data: "Af" },
    { value: "Albania", data: "Al" },
  ];

  const create = (options) => {
    const instance = $input.suggestions({ serviceUrl, type: "country", geoLocation: false, deferRequestBy: 0, ...options }).suggestions();
    helpers.returnGoodStatus(server);
    return instance;
  };

  const showSuggestions = async (instance) => {
    input.value = "A";
    instance.onValueChange();
    server.respond(helpers.responseFor(countries));
    await expect.poll(() => instance.visible).toBe(true);
  };

  beforeAll(() => {
    installJQueryPlugin($);
  });

  beforeEach(() => {
    Suggestions.resetTokens();
    server = helpers.createServer();
    input = document.createElement("input");
    $input = $(input).appendTo(document.body);
  });

  afterEach(() => {
    $input.suggestions("dispose");
    $input.remove();
    server.restore();
  });

  it("Should expose Suggestions class as `$.Suggestions`", () => {
    expect($.Suggestions).toBe(Suggestions);
  });

  it("Should create instance and return it when called without arguments", () => {
    const instance = create();

    expect(instance).toBeInstanceOf(Suggestions);
    expect(instance.el[0]).toBe(input);
    expect(instance.$container[0]).toBe(instance.container);
  });

  it("Should dispose previous instance when initialized again", () => {
    const first = create();
    const onDispose = vi.fn();
    $input.on("suggestions-dispose", onDispose);

    const second = create();

    expect(second).not.toBe(first);
    expect(onDispose).toHaveBeenCalledTimes(1);
  });

  it("Should call instance method by name", () => {
    const instance = create();

    $input.suggestions("setOptions", { minChars: 3 });

    expect(instance.options.minChars).toBe(3);
  });

  it("Should pass event arguments to jQuery handlers", async () => {
    const instance = create();
    const onSelect = vi.fn();
    $input.on("suggestions-select", onSelect);
    await showSuggestions(instance);

    await instance.select(1);

    expect(onSelect).toHaveBeenCalledTimes(1);
    const [event, suggestion, changed] = onSelect.mock.calls[0];
    expect(event.type).toEqual("suggestions-select");
    expect(suggestion).toEqual(expect.objectContaining({ value: "Albania" }));
    expect(changed).toBe(true);
  });

  it("Should keep `event.detail` for native listeners", async () => {
    const instance = create();
    const onSelect = vi.fn();
    input.addEventListener("suggestions-select", onSelect);
    await showSuggestions(instance);

    await instance.select(1);

    expect(onSelect.mock.calls[0][0].detail[0]).toEqual(expect.objectContaining({ value: "Albania" }));
  });

  it("Should pass data of manually triggered event", () => {
    create();
    const onSelect = vi.fn();
    $input.on("suggestions-select", onSelect);

    $input.trigger("suggestions-select", [{ value: "X" }, false]);

    expect(onSelect.mock.calls[0].slice(1)).toEqual([{ value: "X" }, false]);
  });

  it("Should pass container as jQuery object to `beforeRender`", async () => {
    const beforeRender = vi.fn();
    const instance = create({ beforeRender });

    await showSuggestions(instance);

    expect(beforeRender.mock.calls[0][0][0]).toBe(instance.container);
  });

  it("Should use jQuery collection as parent in `constraints`", () => {
    const $parent = $("<input>").appendTo(document.body);
    $parent.suggestions({ serviceUrl, type: "ADDRESS", geoLocation: false });
    const instance = create({ type: "ADDRESS", constraints: $parent });

    expect(instance.getParentInstance()).toBe($parent.suggestions());
    $parent.suggestions("dispose");
    $parent.remove();
  });

  it("Should store instance in jQuery data until dispose", () => {
    const instance = create();
    expect($input.data("suggestions")).toBe(instance);

    const second = create();
    expect($input.data("suggestions")).toBe(second);

    second.dispose();
    expect($input.data("suggestions")).toBeUndefined();
  });

  it("Should request suggestions on events triggered with jQuery", () => {
    create();
    const suggestRequests = () => server.requests.filter((request) => request.url.includes("/suggest/"));

    $input.val("A").trigger("input");
    expect(suggestRequests()).toHaveLength(1);

    $input.val("Al").trigger("keyup");
    expect(suggestRequests()).toHaveLength(2);
  });

  it("Should navigate with `keydown` triggered with jQuery", async () => {
    const instance = create();
    await showSuggestions(instance);

    $input.trigger($.Event("keydown", { which: 40 }));

    expect(instance.selectedIndex).toBe(0);
  });

  it("Should handle native keydown once", async () => {
    const instance = create();
    await showSuggestions(instance);

    helpers.keydown(input, "ArrowDown");

    expect(instance.selectedIndex).toBe(0);
  });

  it("Should ignore events triggered with jQuery after dispose", () => {
    create();
    $input.suggestions("dispose");
    server.requests.length = 0;

    $input.val("A").trigger("input");

    expect(server.requests).toHaveLength(0);
  });
});
