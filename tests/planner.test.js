import test from "node:test";
import assert from "node:assert/strict";
import { planDates, itinerary, isHistory } from "../lib/planner.js";
test("undated wishlists work, invalid stays are rejected", () => {
  assert.equal(planDates("", "").end_date, null);
  assert.throws(() => planDates("", "2027-03-04"));
  assert.throws(() => planDates("2027-03-04", "2027-03-03"));
});
test("stops follow sort order and nights accumulate", () => {
  const stops = itinerary([
    { sort: 2, nights: 3 },
    { sort: 1, nights: 2 },
  ]);
  assert.deepEqual(
    stops.map((s) => [s.day, s.total]),
    [
      [1, 2],
      [3, 5],
    ],
  );
});
test("past and cancelled stays appear in history", () => {
  for (const [status, check_out, expected] of [
    ["accepted", "2027-02-01", true],
    ["cancelled", "2027-03-01", true],
    ["requested", "2027-03-01", false],
  ])
    assert.equal(isHistory({ status, check_out }, "2027-02-01"), expected);
});
