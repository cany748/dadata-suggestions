import helpers from "../helpers";
import { Suggestions } from "@/suggestions";

describe("Geolocation", function () {
  let input, instance, server;
  const serviceUrl = "/some/url";

  beforeEach(function () {
    Suggestions.resetLocation();
    Suggestions.resetTokens();
    server = helpers.createServer();

    input = document.createElement("input");
    document.body.append(input);
    instance = new Suggestions(input, {
      serviceUrl,
      type: "ADDRESS",
    });

    // First request gets service status info
    server.requests.shift().respond(
      200,
      { "Content-type": "application/json" },
      JSON.stringify({
        enrich: true,
        name: "address",
        search: true,
        state: "ENABLED",
      }),
    );
    server.queue.shift();
  });

  afterEach(function () {
    instance.dispose();
    input.remove();
    server.restore();
    Suggestions.resetTokens();
    Suggestions.resetLocation();
  });

  it("Should send geolocation request if no `geoLocation` option specified", function () {
    expect(server.requests.length).toEqual(1);
    expect(server.requests[0].url).toContain("iplocate/address");
  });

  it("Should send geolocation request for party", function () {
    Suggestions.resetLocation();
    server.requests.length = 0;
    server.respond("GET", /status\/party/, [
      200,
      { "Content-type": "application/json" },
      JSON.stringify({
        enrich: false,
        name: "party",
        search: true,
        state: "ENABLED",
      }),
    ]);
    instance = new Suggestions(input, {
      serviceUrl,
      type: "PARTY",
    });
    expect(server.requests[1].url).toContain("iplocate/address");
  });

  it("Should send geolocation request for bank", function () {
    Suggestions.resetLocation();
    server.requests.length = 0;
    server.respond("GET", /status\/bank/, [
      200,
      { "Content-type": "application/json" },
      JSON.stringify({
        enrich: false,
        name: "bank",
        search: true,
        state: "ENABLED",
      }),
    ]);
    instance = new Suggestions(input, {
      serviceUrl,
      type: "BANK",
    });
    expect(server.requests[1].url).toContain("iplocate/address");
  });

  it("Should resolve `getGeoLocation()` with detected location", async () => {
    server.respond("GET", /iplocate\/address/, [
      200,
      { "Content-type": "application/json" },
      JSON.stringify({ location: { data: { kladr_id: "7700000000000" }, value: "1.2.3.4" } }),
    ]);

    await expect(instance.getGeoLocation()).resolves.toEqual({ kladr_id: "7700000000000" });
  });

  it("Should reject `getGeoLocation()` when location is not detected", async () => {
    server.respond("GET", /iplocate\/address/, [200, { "Content-type": "application/json" }, JSON.stringify({ location: null })]);

    await expect(instance.getGeoLocation()).rejects.toThrow();
  });

  it("Should resolve `getGeoLocation()` with location from options", async () => {
    instance.setOptions({ geoLocation: { kladr_id: "50" } });

    await expect(instance.getGeoLocation()).resolves.toEqual({ kladr_id: "50" });
  });

  it("Should send location with request", async () => {
    server.respond("GET", /iplocate\/address/, [
      200,
      { "Content-type": "application/json" },
      JSON.stringify({
        location: {
          data: {
            region: "Москва",
            kladr_id: "7700000000000",
          },
          value: "1.2.3.4",
        },
      }),
    ]);
    await expect.poll(() => instance.geoLocation).toBeTruthy();

    input.value = "A";
    instance.onValueChange();

    expect(server.requests[1].requestBody).toContain('"locations_boost":[{"kladr_id":"7700000000000"}]');
  });

  it("Should not send geolocation request if `geoLocation` set to false", function () {
    server.requests.length = 0;

    instance = new Suggestions(input, {
      serviceUrl,
      type: "ADDRESS",
      geoLocation: false,
    });

    expect(server.requests.length).toEqual(0);
  });

  it("Should not send geolocation request if `geoLocation` set as object", function () {
    server.requests.length = 0;

    instance = new Suggestions(input, {
      serviceUrl,
      type: "ADDRESS",
      geoLocation: {
        kladr_id: 83,
      },
    });

    expect(server.requests.length).toEqual(0);
  });

  it("Should send location set by `geoLocation` option as object", function () {
    instance = new Suggestions(input, {
      serviceUrl,
      type: "ADDRESS",
      geoLocation: {
        kladr_id: "83",
      },
    });

    input.value = "A";
    instance.onValueChange();

    expect(server.requests[1].requestBody).toContain('"locations_boost":[{"kladr_id":"83"}]');
  });

  it("Should send location set by `geoLocation` option as array", function () {
    instance = new Suggestions(input, {
      serviceUrl,
      type: "ADDRESS",
      geoLocation: [{ kladr_id: "77" }, { kladr_id: "50" }],
    });

    input.value = "A";
    instance.onValueChange();

    expect(server.requests[1].requestBody).toContain('"locations_boost":[{"kladr_id":"77"},{"kladr_id":"50"}]');
  });
});

describe("Geolocation boost", () => {
  let input, instance, server;
  const serviceUrl = "/some/url";
  const boost = '"locations_boost":[{"kladr_id":"7700000000000"}]';

  const suggestRequests = () => server.requests.filter((request) => request.url.includes("/suggest/"));
  const search = (value) => {
    input.value = value;
    instance.onValueChange();
    return suggestRequests().at(-1);
  };

  beforeEach(async () => {
    Suggestions.resetLocation();
    Suggestions.resetTokens();
    server = helpers.createServer();
    input = document.createElement("input");
    document.body.append(input);
    instance = new Suggestions(input, { serviceUrl, type: "ADDRESS" });
    const json = { "Content-type": "application/json" };
    const requestTo = (path) => server.requests.find((request) => request.url.includes(path));
    requestTo("/status/").respond(200, json, JSON.stringify({ search: true, enrich: true }));
    requestTo("/iplocate/").respond(200, json, JSON.stringify({ location: { value: "1.2.3.4", data: { kladr_id: "7700000000000" } } }));
    await expect.poll(() => instance.geoLocation).toEqual({ kladr_id: "7700000000000" });
  });

  afterEach(() => {
    instance.dispose();
    input.remove();
    server.restore();
    Suggestions.resetTokens();
    Suggestions.resetLocation();
  });

  it("Should keep detected location in request sent right after `setOptions`", () => {
    instance.setOptions({ count: 3 });

    expect(search("Ab").requestBody).toContain(boost);
  });

  it("Should send detected location in the first request of an instance created later", () => {
    const secondInput = document.createElement("input");
    document.body.append(secondInput);
    const second = new Suggestions(secondInput, { serviceUrl, type: "ADDRESS" });

    secondInput.value = "B";
    second.onValueChange();
    const { requestBody } = suggestRequests().at(-1);
    second.dispose();
    secondInput.remove();

    expect(requestBody).toContain(boost);
  });

  it("Should not send detected location after `geoLocation` is turned off", () => {
    instance.setOptions({ geoLocation: false });

    expect(search("Ac").requestBody).not.toContain("locations_boost");
  });

  it("Should keep location set by option while detection is pending", async () => {
    Suggestions.resetLocation();
    instance.setOptions({ geoLocation: true });
    const detection = instance.getGeoLocation();

    instance.setOptions({ geoLocation: { kladr_id: "50" } });
    server.requests
      .findLast((request) => request.url.includes("/iplocate/"))
      .respond(200, {}, JSON.stringify({ location: { data: { kladr_id: "7700000000000" } } }));
    await detection;

    expect(search("Ab").requestBody).toContain('"locations_boost":[{"kladr_id":"50"}]');
  });
});
