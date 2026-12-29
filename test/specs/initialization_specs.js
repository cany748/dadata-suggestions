import helpers from "../helpers";
import { DEFAULT_OPTIONS, Suggestions } from "@/suggestions";

describe("Initialization", () => {
  let input, instance, server;
  const serviceUrl = "/some/url";

  /**
   * Just a wrapper for a bunch of specs to check that instance is completely initialized
   * Wherever called, runs these specs in current environment
   */
  function checkInitialized() {
    it("Should request service status", function () {
      expect(server.requests.length).toBe(1);
      expect(server.requests[0].url).toContain("/status/fio");
    });

    it("Should create all additional components", function () {
      expect(instance.wrapper).toBeInstanceOf(HTMLElement);
      expect(instance.container).toBeInstanceOf(HTMLElement);
    });
  }

  /**
   * Checks that instance has not been completely initialized
   */
  function checkNotInitialized() {
    it("Should not send anything to server", function () {
      expect(server.requests.length).toBe(0);
    });

    it("Should not create any additional elements", function () {
      expect(instance.wrapper).toBeUndefined();
    });
  }

  beforeEach(function () {
    Suggestions.resetTokens();

    server = helpers.createServer();
  });

  afterEach(function () {
    server.restore();
  });

  describe("visible element", function () {
    beforeEach(function () {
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
    });

    it("Should initialize suggestions options", function () {
      expect(instance.options.serviceUrl).toEqual(serviceUrl);
    });

    checkInitialized();
  });

  describe("check defaults", function () {
    beforeEach(function () {
      input = document.createElement("input");
      document.body.append(input);
      instance = new Suggestions(input, {
        type: "NAME",
      });

      helpers.returnGoodStatus(server);
    });

    afterEach(function () {
      instance.dispose();
      input.remove();
    });

    it("serviceUrl", function () {
      expect(instance.options.serviceUrl).toEqual(DEFAULT_OPTIONS.serviceUrl);
    });

    checkInitialized();
  });

  describe("check custom options", function () {
    beforeEach(function () {
      input = document.createElement("input");
      document.body.append(input);
      instance = new Suggestions(input, {
        type: "NAME",
        serviceUrl: "http://domain.com",
      });

      helpers.returnGoodStatus(server);
    });

    afterEach(function () {
      instance.dispose();
      input.remove();
    });

    it("serviceUrl", function () {
      expect(instance.options.serviceUrl).toEqual("http://domain.com");
    });

    checkInitialized();
  });

  describe("hidden element", function () {
    // create input, but do not add it to DOM
    beforeEach(function () {
      input = document.createElement("input");
      instance = new Suggestions(input, {
        serviceUrl,
        type: "NAME",
      });

      helpers.returnGoodStatus(server);
    });

    afterEach(function () {
      instance.dispose();
      input.remove();
    });

    it("Should initialize suggestions options", function () {
      expect(instance.options.serviceUrl).toEqual(serviceUrl);
    });

    checkNotInitialized();

    it("Should initialize when suggestion is set", function () {
      instance.setSuggestion({ value: "Иван", data: { name: "Иван" } });

      expect(instance.isInitialized()).toBe(true);
      expect(input.value).toEqual("Иван");
    });

    describe("after showed", function () {
      beforeEach(function () {
        document.body.append(input);
      });

      checkNotInitialized();

      describe("and interacted by keyboard", function () {
        beforeEach(function () {
          helpers.keydown(input, " ");
          helpers.returnGoodStatus(server);
        });

        checkInitialized();
      });

      describe("and interacted by mouse", function () {
        beforeEach(function () {
          input.dispatchEvent(new MouseEvent("mouseover"));
          helpers.returnGoodStatus(server);
        });

        checkInitialized();
      });

      describe("below the fold and observed as visible", function () {
        beforeEach(async function () {
          input.style.marginTop = "10000px";
          await expect.poll(() => instance.isInitialized()).toBe(true);
          helpers.returnGoodStatus(server);
        });

        checkInitialized();
      });

      describe("and observed as visible", function () {
        beforeEach(async function () {
          await expect.poll(() => instance.isInitialized()).toBe(true);
          helpers.returnGoodStatus(server);
        });

        checkInitialized();
      });
    });
  });

  describe("element hidden with CSS", () => {
    const suggestRequests = () => server.requests.filter((request) => request.url.includes("/suggest/"));
    const elements = [];
    const append = (style = "") => {
      const element = document.createElement("input");
      element.style.cssText = style;
      document.body.append(element);
      elements.push(element);
      return element;
    };
    const create = (element, options) =>
      new Suggestions(element, { serviceUrl, type: "ADDRESS", geoLocation: false, deferRequestBy: 0, ...options });

    beforeEach(() => {
      input = append("display: none");
    });

    afterEach(() => {
      for (const element of elements.splice(0)) {
        element.suggestions?.dispose();
        element.remove();
      }
    });

    it("Should restrict visible child by constraints of hidden parent", () => {
      const region = append();
      create(region, { bounds: "region" }).setSuggestion({
        value: "обл Самарская",
        data: { region: "Самарская", region_with_type: "обл Самарская" },
      });
      create(input, { bounds: "city", constraints: region });
      const street = append();
      create(street, { bounds: "street", constraints: input });

      street.value = "Мира";
      street.dispatchEvent(new Event("input"));

      expect(suggestRequests()).toHaveLength(1);
      expect(suggestRequests()[0].requestBody).toContain('"locations":[{"region":"Самарская"}]');
    });

    it("Should bind to parent created after the hidden child", async () => {
      const parent = append();
      instance = create(input, { constraints: parent });
      const parentInstance = create(parent);
      input.value = "Мира";

      input.style.display = "";
      await expect.poll(() => instance.isInitialized()).toBe(true);
      parentInstance.clear();

      expect(input.value).toEqual("");
    });

    it("Should fix data", async () => {
      instance = create(input, { bounds: "city" });
      input.value = "Самара";

      instance.fixData();
      server.respond(helpers.responseFor([{ value: "г Самара", data: { city: "Самара", city_with_type: "г Самара" } }]));

      await expect.poll(() => input.value).toEqual("г Самара");
      expect(instance.getSelection().data.city).toEqual("Самара");
    });

    it("Should clear value", () => {
      instance = create(input);
      input.value = "Самара";

      instance.clear();

      expect(input.value).toEqual("");
    });

    it("Should keep constraints changed before initialization", async () => {
      instance = create(input, { constraints: { locations: { region: "Самарская" } } });
      const [id] = Object.keys(instance.constraints);
      instance.removeConstraint(id);
      instance.addConstraint({ locations: { region: "Московская" } });

      input.style.display = "";
      await expect.poll(() => instance.isInitialized()).toBe(true);
      input.value = "Мира";
      input.dispatchEvent(new Event("input"));

      expect(suggestRequests()[0].requestBody).toContain('"locations":[{"region":"Московская"}]');
    });

    it("Should stay disabled when becomes visible", async () => {
      instance = create(input);
      instance.disable();

      input.style.display = "";
      await expect.poll(() => instance.isInitialized()).toBe(true);

      expect(instance.isUnavailable()).toBe(true);
    });

    it("Should be available when becomes visible", async () => {
      instance = create(input);
      expect(instance.isUnavailable()).toBe(true);

      input.style.display = "";

      await expect.poll(() => instance.isUnavailable()).toBe(false);
    });

    it("Should initialize below the fold when `html` has viewport height", async () => {
      document.documentElement.style.height = "100%";
      input.style.marginTop = "10000px";
      instance = create(input);

      input.style.display = "";

      try {
        await expect.poll(() => instance.isInitialized()).toBe(true);
      } finally {
        document.documentElement.style.height = "";
      }
    });

    it("Should request suggestions on the focus that initializes the element", async () => {
      instance = create(input);
      input.value = "Самара";

      input.style.display = "";
      input.focus();

      await expect.poll(() => suggestRequests().length).toBe(1);
    });
  });
});
