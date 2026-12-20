import test from "node:test";
import assert from "node:assert/strict";
import { available, canonicalPath, origin, xml, jsonLd } from "../lib/seo.js";
test("origin requires an HTTPS site root", () => {
  for (const bad of [
    "http://localhost:3000",
    "https://example.org/path",
    "https://127.0.0.1",
    "bad",
  ])
    assert.equal(origin(bad), null);
  assert.equal(origin("https://example.org/"), "https://example.org");
});
test("published directory groups and pagination", () => {
  const c = { categories: { family: 1 }, counties: { kilifi: 3 } };
  assert.ok(available(c, "camping-types", "family"));
  assert.ok(available(c, "destinations", "kilifi"));
  assert.ok(!available(c, "constituencies", "empty"));
  assert.equal(canonicalPath("/campsites", 12), "/campsites?offset=12");
  assert.equal(canonicalPath("/campsites", 0), "/campsites");
});
test("safe XML and JSON-LD", () => {
  assert.match(xml(["a&b"], true), /<sitemap><loc>a&amp;b<\/loc>/);
  assert.match(xml(["url"]), /<urlset /);
  assert.ok(!jsonLd({ name: "</script>" }).includes("<"));
});
