import helpers from "../helpers";
import { Suggestions } from "@/suggestions";

describe("Promo block", function () {
  let input, instance, server;
  const serviceUrl = "/some/url";
  const token = "1234";

  const query = async () => {
    input.value = "ант";
    instance.onValueChange();
    server.respond(helpers.responseFor([{ value: "Антон" }, { value: "Антонина" }]));
    await expect.poll(() => instance.visible).toBe(true);
    return instance.container.querySelector(".suggestions-promo");
  };

  const queryNothing = () => {
    input.value = "фф";
    instance.onValueChange();
    server.respond(helpers.responseFor([]));
    return instance.container.querySelector(".suggestions-promo");
  };

  // styles are not loaded in tests, so promo block is hidden only by `.suggestions-promo { display: none }`
  const isShown = (promo) => promo.style.display === "block" && promo.querySelector("a") !== null;

  const respondStatus = async (headers) => {
    server.respond([200, headers, '{ "search": true }']);
    await expect.poll(() => "plan" in instance.status).toBe(true);
  };

  beforeEach(function () {
    Suggestions.resetTokens();
    server = helpers.createServer();
    input = document.createElement("input");
    document.body.append(input);
    instance = new Suggestions(input, {
      serviceUrl,
      type: "NAME",
      token,
    });
  });

  afterEach(function () {
    instance.dispose();
    input.remove();
    server.restore();
    Suggestions.resetTokens();
  });

  it("Should set plan according to server", async () => {
    expect(server.requests.length).toEqual(1);
    expect(server.requests[0].url).toMatch(/status\/fio/);

    await respondStatus({ "X-Plan": "FREE" });

    expect(instance.status.plan).toEqual("FREE");
  });

  it("Should show promo block for free plan", async () => {
    await respondStatus({ "X-Plan": "FREE" });

    const promo = await query();

    expect(isShown(promo)).toBe(true);
  });

  it("Promo link should lead to Dadata", async () => {
    await respondStatus({ "X-Plan": "FREE" });

    const promo = await query();
    const link = promo.querySelector("a");

    expect(link.href).toEqual("https://dadata.ru/suggestions/?utm_source=dadata&utm_medium=module&utm_campaign=suggestions-jquery");
  });

  it("Should NOT show promo block for premium plan", async () => {
    await respondStatus({ "X-Plan": "MEDIUM" });

    expect(isShown(await query())).toBe(false);
  });

  it("Should NOT show promo block for standalone suggestions", async () => {
    await respondStatus({ "X-Plan": "NONE" });

    expect(isShown(await query())).toBe(false);
  });

  it("Should NOT show promo block if header is missing", async () => {
    await respondStatus({});

    expect(isShown(await query())).toBe(false);
  });

  it("Should not show when response is empty", async () => {
    await respondStatus({ "X-Plan": "FREE" });

    expect(queryNothing()).toBeNull();
  });
});
