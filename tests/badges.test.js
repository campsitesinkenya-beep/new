import test from "node:test";
import assert from "node:assert/strict";
import { badges, group } from "../lib/badges.js";

test("badges are grouped by camp in a steady order", () => {
  assert.equal(new Set(badges.map((b) => b.slug)).size, badges.length);
  const rows = ["waterside", "retired-badge", "top-pick"].map((badge) => ({
    campsite_id: "a",
    badge,
    note: null,
  }));
  const camps = group([...rows, { campsite_id: "b", badge: "stargazer" }]);
  assert.deepEqual(
    camps.get("a").map((b) => b.slug),
    ["top-pick", "waterside"],
  );
  assert.equal(camps.get("b")[0].name, "Stargazer");
  assert.equal(group([]).size, 0);
});
