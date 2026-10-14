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
});
