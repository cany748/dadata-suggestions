import helpers from "../helpers";
import { Suggestions } from "@/suggestions";

describe("Fias", function () {
  let input, instance, server;
  const serviceUrl = "/some/url";

  beforeEach(function () {
    Suggestions.resetTokens();
    server = helpers.createServer();

    input = document.createElement("input");
    document.body.append(input);
    instance = new Suggestions(input, {
      serviceUrl,
      type: "FIAS",
      geoLocation: false,
      // disable mobile view features
      mobileWidth: NaN,
    });

    helpers.returnGoodStatus(server);
    server.requests.length = 0;
  });

  afterEach(function () {
    instance.dispose();
    input.remove();
    server.restore();
  });

  it("Should support planning structure in locations", function () {
    instance.setOptions({
      constraints: {
        locations: [{ planning_structure_fias_id: "123" }],
      },
    });

    input.value = "Jam";
    instance.onValueChange();

    expect(server.requests[0].requestBody).toContain('"locations":[{"planning_structure_fias_id":"123"}');
  });

  it("Should support planning structure in bounds", function () {
    instance.setOptions({
      bounds: "planning_structure",
    });

    input.value = "Jam";
    instance.onValueChange();

    expect(server.requests[0].requestBody).toContain('"from_bound":{"value":"planning_structure"}');
    expect(server.requests[0].requestBody).toContain('"to_bound":{"value":"planning_structure"}');
  });

  it("Should compose value of planning structure within bounds", function () {
    instance.setOptions({ bounds: "planning_structure" });

    instance.setSuggestion({
      value: "обл Московская, тер СНТ Ромашка",
      data: { region_with_type: "обл Московская", planning_structure_with_type: "тер СНТ Ромашка" },
    });

    expect(input.value).toEqual("тер СНТ Ромашка");
  });

  it("Should not iplocate", function () {
    const secondInput = document.createElement("input");
    document.body.append(secondInput);
    server.requests.length = 0;

    const second = new Suggestions(secondInput, { serviceUrl, type: "FIAS" });

    expect(server.requests.some((request) => request.url.includes("iplocate"))).toBe(false);
    second.dispose();
    secondInput.remove();
  });

  it("Should not enrich", async () => {
    input.value = "Р";
    instance.onValueChange();
    server.respond(helpers.responseFor([{ value: "Москва", data: { city: "Москва", qc: null } }]));
    await expect.poll(() => instance.visible).toBe(true);

    server.requests.length = 0;
    instance.selectedIndex = 0;
    helpers.hitEnter(input);

    expect(server.requests.length).toEqual(0);
  });

  it("Should keep block and building in value composed within bounds", function () {
    instance.setOptions({ bounds: "street-house" });

    instance.setSuggestion({
      value: "г Самара, ул Ленина, д 1 к 2 стр 3",
      data: {
        city_with_type: "г Самара",
        street_with_type: "ул Ленина",
        house_type: "д",
        house: "1",
        block_type: "к",
        block: "2",
        building_type: "стр",
        building: "3",
      },
    });

    expect(input.value).toEqual("ул Ленина, д 1 к 2 стр 3");
  });
});
