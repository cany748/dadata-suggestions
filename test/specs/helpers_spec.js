import helpers from "../helpers";
import { getBoundedValue, getLocation } from "@/suggestions";

describe("getLocation", () => {
  let server;

  beforeEach(() => {
    server = helpers.createServer();
  });

  afterEach(() => {
    server.restore();
  });

  it("Should request location by IP with token", async () => {
    const location = { value: "г Москва", data: { kladr_id: "7700000000000" } };
    const result = getLocation({ token: "123", serviceUrl: "/some/url" });

    server.respond(JSON.stringify({ location }));

    await expect(result).resolves.toEqual(location);
    expect(server.requests[0].url).toEqual("/some/url/iplocate/address");
    expect(server.requests[0].method).toEqual("GET");
    expect(server.requests[0].requestHeaders.Authorization).toEqual("Token 123");
  });

  it("Should resolve with null when location is not detected", async () => {
    const result = getLocation({ serviceUrl: "/some/url" });

    server.respond(JSON.stringify({ location: null }));

    await expect(result).resolves.toBeNull();
  });
});

describe("getBoundedValue", () => {
  const suggestion = {
    value: "г Москва, ул Тверская, д 1",
    unrestricted_value: "101000, г Москва, ул Тверская, д 1",
    data: {
      region_with_type: "г Москва",
      region: "Москва",
      city_with_type: "г Москва",
      city: "Москва",
      street_with_type: "ул Тверская",
      street: "Тверская",
      house_type: "д",
      house: "1",
    },
  };

  it("Should return address value within bounds", () => {
    expect(getBoundedValue({ suggestion, bounds: "city-street" })).toEqual("г Москва, ул Тверская");
    expect(getBoundedValue({ suggestion, bounds: "street" })).toEqual("ул Тверская");
  });

  it("Should include city district only when it is the only bound", () => {
    const data = { ...suggestion.data, city_district_with_type: "Тверской р-н", city_district_fias_id: "123" };

    expect(getBoundedValue({ suggestion: { ...suggestion, data }, bounds: "city-street" })).toEqual("г Москва, ул Тверская");
    expect(getBoundedValue({ suggestion: { ...suggestion, data }, bounds: "city_district" })).toEqual("Тверской р-н");
  });
});
