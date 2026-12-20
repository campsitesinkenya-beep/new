import { test } from "node:test";
import assert from "node:assert/strict";
import {
  paragraphs,
  places,
  distance,
  recommendations,
  fits,
} from "../lib/linking.js";
import { analyse, publicPath } from "../lib/link-audit.js";
const camp = {
  slug: "base",
  lat: -1,
  lng: 36,
  county_slug: "nakuru",
  county: "Nakuru",
  destination: { name: "Naivasha", slug: "naivasha" },
  categories: [{ name: "Lakeside", slug: "lake" }],
};
test("distance uses km, excludes missing coordinates and duplicates", () => {
  const near = { ...camp, slug: "next", lat: -1.1 },
    far = { ...camp, slug: "far", lat: -2 };
  assert.ok(Math.abs(distance(camp, near) - 11.12) < 0.1);
  assert.equal(distance(camp, { ...near, lng: null }), Infinity);
  const r = recommendations(camp, [
    camp,
    near,
    far,
    { ...far, slug: "unrelated", categories: [] },
  ]);
  assert.deepEqual(
    r.nearby.map((x) => x.slug),
    ["next"],
  );
  assert.deepEqual(
    r.similar.map((x) => x.slug),
    ["far"],
  );
});
test("only real geographic and style relationships", () => {
  assert.deepEqual(
    places(camp).map((x) => x.href),
    ["/counties/nakuru", "/destinations/naivasha", "/camping-types/lake"],
  );
  assert.ok(fits(camp, { type: "beach,lake", destination: "naivasha" }));
  assert.ok(!fits(camp, { type: "beach", destination: "naivasha" }));
  assert.ok(!fits(camp, { sort: "nearest" }));
});
test("linked text respects boundaries, manual overrides and targets", () => {
  const lines = paragraphs(
    "# Naivasha\nNaivashan\nVisit Naivasha.\nNaivasha again\n[Lake stays](/camping-types/lake)\n[Naivasha]()\n[bad](javascript:bad)\n[self](/counties/nakuru)",
    places(camp),
    "/counties/nakuru",
  );
  assert.deepEqual(
    lines
      .flat()
      .filter((x) => x.href)
      .map((x) => x.text),
    ["Naivasha", "Lake stays"],
  );
  assert.equal(lines[2].map((x) => x.text).join(""), "Visit Naivasha.");
});
test("audit scope includes pagination without offsite or private pages", () => {
  const base = "https://example.org/campsites";
  assert.equal(publicPath("?offset=12", base), "/campsites?offset=12");
  for (const path of [
    "/admin",
    "//other.org/",
    "/campsites?q=x",
    "/api/search-console",
    "/track",
    "javascript:alert(1)",
  ])
    assert.equal(publicPath(path, base), null);
});
test("audit separates orphans, noindex, broken URLs, depth, guide gaps and anchors", () => {
  const row = (path, targets = [], more = {}) => ({
    path,
    ok: true,
    links: targets.map((to) => ({ to, label: "Visit" })),
    ...more,
  });
  const pages = [
    row("/", ["/guides/g", "/guides/g", "/dead"]),
    row("/guides/g", ["/counties/n"]),
    row("/counties/n", ["/"]),
    row("/counties/o"),
    row("/empty", [], { noindex: true }),
    row("/dead", [], { ok: false }),
  ];
  const r = analyse(pages, new Set(pages.map((p) => p.path)));
  assert.equal(r.issues.length, 2);
  assert.equal(r.edges, 4);
  assert.equal(r.anchors[0][1], 5);
  assert.equal(r.orphans[0].path, "/counties/o");
  assert.equal(r.gaps.length, 1);
  assert.equal(r.rows.find((n) => n.path === "/counties/n").depth, 2);
});
test("a camp can connect to guides for multiple destinations", () => {
  const c = { ...camp, otherDestinations: [{ name: "Other", slug: "other" }] };
  assert.ok(fits(c, { destination: "other" }));
  assert.ok(places(c).some((x) => x.href === "/destinations/other"));
});
