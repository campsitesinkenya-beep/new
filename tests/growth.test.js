import test from "node:test";
import assert from "node:assert/strict";
import { firstSource } from "../lib/growth.js";
import { overlap, editorial, validMove } from "../lib/editorial.js";
import { googleRequest } from "../lib/search-console.js";
test("first source preserves partner codes and strips referral paths", () => {
  const base = "https://example.org/";
  assert.equal(
    firstSource(base + "?utm_source=Newsletter&ref=link"),
    "utm:newsletter",
  );
  assert.equal(firstSource(base + "?ref=Partner1"), "ref:partner1");
  assert.equal(
    firstSource(
      base + "?ref=bad@email.com",
      "https://search.test/private?q=name",
    ),
    "search.test",
  );
  assert.equal(firstSource(base, base + "page"), "direct");
});
test("search queries with multiple landing pages are flagged once", () => {
  const rows = ["a", "b", "a"].map((p) => ({ keys: ["camping", p] }));
  assert.deepEqual(overlap(rows), [{ query: "camping", pages: ["a", "b"] }]);
  const req = googleRequest("performance", "", "https://example.org");
  const q = JSON.parse(req.body);
  assert.equal(
    (Date.parse(q.endDate) - Date.parse(q.startDate)) / 86400000,
    27,
  );
  assert.deepEqual(q.dimensions, ["query", "page"]);
});
test("normalised duplicate copy and stale pages", () => {
  const pages = editorial(
    ["a", "b"].map((path) => ({
      path,
      title: "Camping",
      updated_at: "2020-01-01",
      body: "Camping near the lake. ".repeat(4),
    })),
  );
  assert.ok(
    pages.every(
      (p) =>
        p.flags.includes("Review age") &&
        p.flags.some((x) => x.startsWith("Duplicate copy")),
    ),
  );
});
test("redirects cannot chain, hijack a published URL or point off site", () => {
  const pages = new Set(["/guides/new", "/guides/active"]);
  assert.ok(validMove("/old", "/guides/new", pages, []));
  assert.ok(!validMove("/old", "//test.com", pages, []));
  assert.ok(!validMove("/guides/active", "/guides/new", pages, []));
  assert.ok(
    !validMove("/old", "/guides/new", pages, [
      { old_path: "/other", new_path: "/old" },
    ]),
  );
});
