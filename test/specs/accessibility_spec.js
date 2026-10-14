import helpers from "../helpers";
import { Suggestions } from "@/suggestions";

describe("Accessibility", () => {
  let input, instance, server;
  const countries = [
    { value: "Afghanistan", data: "Af" },
    { value: "Albania", data: "Al" },
    { value: "Andorra", data: "An" },
  ];

  const options = () => [...instance.container.querySelectorAll("[role=option]")];
  const liveRegion = () => instance.wrapper.querySelector("[role=status]");
  const show = async (suggestions = countries) => {
    input.value = "A";
    instance.onValueChange();
    server.respond(helpers.responseFor(suggestions));
    await expect.poll(() => instance.container.style.display).toEqual("");
  };

  beforeEach(() => {
    Suggestions.resetTokens();
    server = helpers.createServer();
    input = document.createElement("input");
    document.body.append(input);
    instance = new Suggestions(input, { serviceUrl: "/some/url", type: "country", geoLocation: false, deferRequestBy: 0 });
    helpers.returnGoodStatus(server);
  });

  afterEach(() => {
    instance.dispose();
    input.remove();
    server.restore();
  });

  it("Should describe input as collapsed combobox controlling the listbox", () => {
    expect(input.getAttribute("role")).toEqual("combobox");
    expect(input.getAttribute("aria-autocomplete")).toEqual("list");
    expect(input.getAttribute("aria-expanded")).toEqual("false");
    expect(input.getAttribute("aria-controls")).toEqual(instance.container.id);
    expect(instance.container.getAttribute("role")).toEqual("listbox");
  });

  it("Should expand combobox and announce number of suggestions", async () => {
    await show();

    expect(input.getAttribute("aria-expanded")).toEqual("true");
    expect(options()).toHaveLength(3);
    expect(liveRegion().textContent).toEqual("Найдено 3 варианта");
  });

  it("Should announce `noSuggestionsHint` when nothing found", async () => {
    instance.setOptions({ noSuggestionsHint: "Ничего не найдено" });

    await show([]);

    expect(liveRegion().textContent).toEqual("Ничего не найдено");
  });

  it("Should reference active option with `aria-activedescendant`", async () => {
    await show();

    helpers.keydown(input, "ArrowDown");
    helpers.keydown(input, "ArrowDown");

    expect(input.getAttribute("aria-activedescendant")).toEqual(options()[1].id);
    expect(options().map((option) => option.getAttribute("aria-selected"))).toEqual(["false", "true", "false"]);

    helpers.keydown(input, "ArrowUp");
    helpers.keydown(input, "ArrowUp");
    expect(input.hasAttribute("aria-activedescendant")).toBe(false);
  });

  it("Should collapse combobox when suggestions are hidden", async () => {
    await show();
    helpers.keydown(input, "ArrowDown");

    helpers.keydown(input, "Escape");

    expect(input.getAttribute("aria-expanded")).toEqual("false");
    expect(input.hasAttribute("aria-activedescendant")).toBe(false);
    expect(liveRegion().textContent).toEqual("");
  });

  it("Should remove ARIA attributes on dispose", () => {
    instance.dispose();

    expect(input.hasAttribute("role")).toBe(false);
    expect(input.hasAttribute("aria-expanded")).toBe(false);
    expect(input.hasAttribute("aria-controls")).toBe(false);
  });
});
