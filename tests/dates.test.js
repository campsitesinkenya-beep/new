import test from "node:test";
import assert from "node:assert/strict";
import {
  choose,
  column,
  nightsBetween,
  shift,
  shiftMonth,
} from "../lib/dates.js";

test("calendar arithmetic crosses months and years", () => {
  assert.equal(shift("2026-12-31", 1), "2027-01-01");
  assert.equal(shift("2028-03-01", -1), "2028-02-29");
  assert.equal(shiftMonth("2026-12", 1), "2027-01");
  assert.equal(shiftMonth("2027-01", -1), "2026-12");
  assert.equal(nightsBetween("2026-12-30", "2027-01-02"), 3);
  assert.equal(nightsBetween("2026-12-30", ""), 0);
  assert.equal(column("2026-12-21"), 1);
  assert.equal(column("2026-12-27"), 7);
});
test("tapping dates builds a range", () => {
  const one = choose({ start: "", end: "" }, "2026-12-25");
  assert.deepEqual(one, { start: "2026-12-25", end: "" });
  const two = choose(one, "2026-12-27");
  assert.equal(two.end, "2026-12-27");
  assert.equal(choose(one, "2026-12-24").start, "2026-12-24");
  assert.deepEqual(choose(two, "2026-12-30"), { start: "2026-12-30", end: "" });
});
