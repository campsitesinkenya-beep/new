import test from "node:test";
import assert from "node:assert/strict";
import { nights, monthDates } from "../lib/calendar.js";
test("inclusive dates respect leap years and calendar boundaries", () => {
  assert.equal(monthDates("2028-02").length, 29);
  assert.deepEqual(nights("2026-12-31", "2027-01-01"), [
    "2026-12-31",
    "2027-01-01",
  ]);
  assert.throws(() => nights("2027-02-04", "2027-02-01"));
  assert.throws(() => nights("2027-01-01", "2028-01-02"));
});
