import test from "node:test";
import assert from "node:assert/strict";
import {
  badgeProblem,
  colours,
  contrast,
  group,
  slugify,
  split,
} from "../lib/badges.js";

const list = [
  { slug: "late", name: "Late", sort: 20, active: true },
  { slug: "early", name: "Early", sort: 10, active: true },
  { slug: "hidden", name: "Hidden", sort: 5, active: false },
];
test("badges are grouped by camp in the chosen order", () => {
  const rows = ["late", "hidden", "gone", "early"].map((badge) => ({
    campsite_id: "a",
    badge,
  }));
  assert.deepEqual(
    group(rows, list)
      .get("a")
      .map((b) => b.slug),
    ["early", "late"],
  );
  const joined = [{ campsite_id: "b", badge: "early", badges: list[1] }];
  assert.equal(group(joined).get("b")[0].name, "Early");
  assert.equal(group([], list).size, 0);
});
test("bulk awards skip camps that are full or already have the badge", () => {
  const awards = [
    { campsite_id: "a", badge: "early" },
    ...["w", "x", "y", "z"].map((badge) => ({ campsite_id: "b", badge })),
  ];
  assert.deepEqual(split(["a", "b", "c"], "early", awards), {
    ready: ["c"],
    has: ["a"],
    full: ["b"],
  });
});
test("a badge needs a name, a meaning and readable colours", () => {
  const good = {
    name: "Quiet",
    about: "No loud music.",
    back: "#173f28",
    front: "#ffca53",
  };
  assert.equal(badgeProblem(good), "");
  assert.match(badgeProblem({ ...good, name: " " }), /name/);
  assert.match(badgeProblem({ ...good, front: "#1a4a30" }), /too close/);
  for (const [name, back, front] of colours)
    assert.ok(contrast(back, front) >= 3, name);
  assert.equal(slugify("  Kids’ Café & Pool! "), "kids-cafe-pool");
});
