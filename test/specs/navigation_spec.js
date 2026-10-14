import helpers from "../helpers";
import { Suggestions } from "@/suggestions";

describe("Keyboard navigation", function () {
  let input, instance, server;
  const serviceUrl = "/some/url";
  const suggestions = [
    { value: "Afghanistan", data: "Af" },
    { value: "Albania", data: "Al" },
    { value: "Andorra", data: "An" },
  ];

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

  it("Should select first suggestion on DOWN key in textbox", async () => {
    instance.selectedIndex = -1;

    input.value = "A";
    instance.onValueChange();
    server.respond(helpers.responseFor(suggestions));
    await expect.poll(() => instance.visible).toBe(true);
    helpers.keydown(input, "ArrowDown");

    expect(instance.selectedIndex).toBe(0);
    expect(input.value).toEqual(suggestions[0].value);
  });

  it("Should recognize keys by `keyCode` when `key` is not set", async () => {
    input.value = "A";
    instance.onValueChange();
    server.respond(helpers.responseFor(suggestions));
    await expect.poll(() => instance.visible).toBe(true);
    input.dispatchEvent(new KeyboardEvent("keydown", { keyCode: 40, bubbles: true, cancelable: true }));

    expect(instance.selectedIndex).toBe(0);
  });

  it("Should select last suggestion on UP key in textbox", async () => {
    instance.selectedIndex = -1;

    input.value = "A";
    instance.onValueChange();
    server.respond(helpers.responseFor(suggestions));
    await expect.poll(() => instance.visible).toBe(true);
    helpers.keydown(input, "ArrowUp");

    expect(instance.selectedIndex).toBe(2);
    expect(input.value).toEqual(suggestions[2].value);
  });

  it("Should select textbox on DOWN key in last suggestion", async () => {
    instance.selectedIndex = -1;

    input.value = "A";
    instance.onValueChange();
    server.respond(helpers.responseFor(suggestions));
    await expect.poll(() => instance.visible).toBe(true);
    instance.selectedIndex = 2;
    helpers.keydown(input, "ArrowDown");

    expect(instance.selectedIndex).toBe(-1);
    expect(input.value).toEqual("A");
  });
});

describe("Keyboard", () => {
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
  const shownValues = () => Array.from(input.nextElementSibling.querySelectorAll(".suggestions-suggestion"), (el) => el.textContent);
  const activeValue = () => input.nextElementSibling.querySelector(".suggestions-selected")?.textContent;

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

  it("ESC should restore typed value and hide dropdown", async () => {
    await showSuggestions();
    keydown("ArrowDown");
    expect(input.value).toEqual("Afghanistan");

    keydown("Escape");

    expect(input.value).toEqual("A");
    expect(instance.visible).toBe(false);
    expect(shownValues()).toEqual([]);
  });
  it("ESC should abort pending request so that the dropdown stays closed", async () => {
    await showSuggestions();
    type("Al");
    const pending = suggestRequests()[1];

    keydown("Escape");

    expect(pending.aborted).toBe(true);
    expect(shownValues()).toEqual([]);
  });
  it("DOWN should reopen hidden dropdown without a new request", async () => {
    await showSuggestions();
    keydown("Escape");

    keydown("ArrowDown");

    expect(shownValues()).toEqual(["Afghanistan", "Albania", "Andorra"]);
    expect(suggestRequests()).toHaveLength(1);
  });
  it("DOWN after selection should reopen dropdown with selected suggestion highlighted", async () => {
    await showSuggestions();
    await instance.select(1);
    expect(instance.visible).toBe(false);

    keydown("ArrowDown");

    expect(shownValues()).toEqual(["Afghanistan", "Albania", "Andorra"]);
    expect(activeValue()).toEqual("Albania");
  });
  it("DOWN should not open dropdown that contains only current selection", () => {
    instance = new Suggestions(input, { serviceUrl, type: "country" });
    instance.setSuggestion({ value: "Albania", data: { code: "AL" } });

    keydown("ArrowDown");

    expect(instance.visible).toBe(false);
    expect(shownValues()).toEqual([]);
  });
  it("Should scroll dropdown to keep active suggestion visible", async () => {
    await showSuggestions();
    const container = input.nextElementSibling.firstElementChild;
    container.style.overflowY = "auto";
    container.style.maxHeight = "30px";
    for (const item of container.children) item.style.height = "20px";

    keydown("ArrowDown");
    keydown("ArrowDown");
    keydown("ArrowDown");
    expect(container.scrollTop).toBeGreaterThan(0);
    const lastItem = [...container.querySelectorAll(".suggestions-suggestion")].at(-1);
    expect(lastItem.offsetTop - container.offsetTop + lastItem.offsetHeight).toBeLessThanOrEqual(
      container.scrollTop + container.clientHeight,
    );

    keydown("ArrowUp");
    keydown("ArrowUp");
    expect(container.scrollTop).toBe(container.firstElementChild.nextElementSibling.offsetTop - container.offsetTop);
  });
  it("UP should move to the previous suggestion", async () => {
    await showSuggestions();
    keydown("ArrowDown");
    keydown("ArrowDown");

    keydown("ArrowUp");

    expect(activeValue()).toEqual("Afghanistan");
    expect(input.value).toEqual("Afghanistan");
  });
  it("UP on the first suggestion should deactivate it and restore typed value", async () => {
    await showSuggestions();
    keydown("ArrowDown");

    keydown("ArrowUp");

    expect(activeValue()).toBeUndefined();
    expect(input.value).toEqual("A");
    expect(instance.visible).toBe(true);
  });
  describe("default actions", () => {
    const create = (options) => {
      instance = new Suggestions(input, { serviceUrl, type: "country", deferRequestBy: 0, ...options });
      helpers.returnGoodStatus(server);
    };

    it.each(["ArrowUp", "ArrowDown", "Escape", "Tab", "Enter", " ", "a", "Backspace"])(
      "%s should NOT be prevented when suggestions are hidden",
      (key) => {
        create({ tabDisabled: true, triggerSelectOnSpace: true });

        expect(keydown(key).defaultPrevented).toBe(false);
      },
    );

    it.each(["ArrowUp", "ArrowDown", "Escape", "Enter"])("%s should be prevented when suggestions are visible", async (key) => {
      await showSuggestions();

      expect(keydown(key).defaultPrevented).toBe(true);
    });

    it.each(["a", "1", "Backspace", "Delete"])("%s should NOT be prevented when suggestions are visible", async (key) => {
      await showSuggestions();

      expect(keydown(key).defaultPrevented).toBe(false);
    });

    it("ENTER should be prevented even when `triggerSelectOnEnter` is false", async () => {
      await showSuggestions({ triggerSelectOnEnter: false });

      expect(keydown("Enter").defaultPrevented).toBe(true);
    });

    it("SPACE should be prevented only with `triggerSelectOnSpace` and cursor at the end", async () => {
      await showSuggestions({ triggerSelectOnSpace: false });
      expect(keydown(" ").defaultPrevented).toBe(false);

      instance.setOptions({ triggerSelectOnSpace: true });
      input.setSelectionRange(input.value.length, input.value.length);
      expect(keydown(" ").defaultPrevented).toBe(true);
    });

    it("Should ignore all keys while disabled", async () => {
      await showSuggestions({ tabDisabled: true });
      instance.disable();

      for (const key of ["ArrowDown", "Enter", "Escape", "Tab"]) {
        expect(keydown(key).defaultPrevented).toBe(false);
      }
    });
  });

  it("Should prevent default action of navigation keys but not of regular keys", async () => {
    await showSuggestions();

    expect(keydown("ArrowDown").defaultPrevented).toBe(true);
    expect(keydown("a").defaultPrevented).toBe(false);
  });
  it("TAB should move focus by default", async () => {
    await showSuggestions();

    expect(keydown("Tab").defaultPrevented).toBe(false);
  });
  it("TAB should be blocked when `tabDisabled` is set", async () => {
    await showSuggestions({ tabDisabled: true });

    expect(keydown("Tab").defaultPrevented).toBe(true);
  });
});
