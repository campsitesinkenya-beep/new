import test from "node:test";
import assert from "node:assert/strict";
import { generateKeyPairSync } from "node:crypto";
import { callGoogle, permitted, googleRequest } from "../lib/search-console.js";
const site = "https://www.campsitesinkenya.co.ke";
test("only active administrators", () => {
  for (const role of ["admin", "super_admin"])
    assert.ok(permitted(role, false));
  for (const args of [
    ["admin", true],
    ["admin", undefined],
    ["camper", false],
    ["owner", false],
    ["moderator", false],
  ])
    assert.ok(!permitted(...args));
});
test("inspection scope is limited to public routes", () => {
  for (const path of [
    "//other.org/",
    "/admin",
    "/account",
    "/trips/private",
    "/campsites?q=x",
    "/guides/x/y",
    "/reset#token",
  ])
    assert.throws(() => googleRequest("inspect", path, site));
  assert.throws(() =>
    googleRequest("submit", "/", site, "sc-domain:other.org"),
  );
  assert.throws(() => googleRequest("publish", "/", site));
  const request = googleRequest(
    "inspect",
    "/guides/camping-in-naivasha",
    site,
    "sc-domain:campsitesinkenya.co.ke",
  );
  assert.equal(
    JSON.parse(request.body).inspectionUrl,
    site + "/guides/camping-in-naivasha",
  );
  assert.equal(request.method, "POST");
});
test("sitemap submission, status and URL inspection use distinct Google operations", async () => {
  const { privateKey } = generateKeyPairSync("rsa", { modulusLength: 2048 });
  const credentials = JSON.stringify({
    client_email: "test@example.org",
    private_key: privateKey.export({ type: "pkcs8", format: "pem" }),
  });
  for (const [action, method, key] of [
    ["submit", "PUT", "Submission"],
    ["status", "GET", "Processing"],
    ["inspect", "POST", "Verdict"],
  ]) {
    const result = await callGoogle(
      googleRequest(action, "/", site),
      credentials,
      async (url, init) => {
        if (url === "https://oauth2.googleapis.com/token")
          return Response.json({ access_token: "fake" });
        assert.equal(init.headers.Authorization, "Bearer fake");
        assert.equal(init.method, method);
        if (method === "POST")
          assert.equal(
            url,
            "https://searchconsole.googleapis.com/v1/urlInspection/index:inspect",
          );
        else
          assert.ok(
            url.endsWith(
              "/sitemaps/" + encodeURIComponent(site + "/sitemap.xml"),
            ),
          );
        return method === "PUT"
          ? new Response(null, { status: 204 })
          : Response.json({
              isPending: true,
              inspectionResult: { indexStatusResult: { verdict: "PASS" } },
            });
      },
    );
    assert.ok(result[key]);
  }
});
