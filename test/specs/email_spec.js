import helpers from "../helpers";
import { Suggestions } from "@/suggestions";

describe("Email", function () {
  let input, instance, server;
  const serviceUrl = "/some/url";

  beforeEach(function () {
    Suggestions.resetTokens();

    server = helpers.createServer();

    input = document.createElement("input");
    document.body.append(input);
    instance = new Suggestions(input, {
      serviceUrl,
      type: "EMAIL",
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

  it("Should request local part by default", function () {
    input.value = "jam";
    instance.onValueChange();

    expect(server.requests.length).toEqual(1);
  });

  it("Should not request until @ typed", function () {
    instance.setOptions({
      suggest_local: false,
    });

    input.value = "jam";
    instance.onValueChange();

    expect(server.requests.length).toEqual(0);
  });
});
