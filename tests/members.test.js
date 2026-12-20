import test from "node:test";
import assert from "node:assert/strict";
import { estimate, stayRange, videoId } from "../lib/members.js";
test("only YouTube links produce embeddable IDs", () => {
  for (const u of [
    "https://youtu.be/abcdefghijk?t=8",
    "https://www.youtube.com/watch?v=abcdefghijk",
    "https://youtube.com/shorts/abcdefghijk",
  ])
    assert.equal(videoId(u), "abcdefghijk");
  for (const u of [
    "https://youtube.com.fake.org/watch?v=abcdefghijk",
    "javascript:alert(1)",
    "https://youtube.com/watch?v=wrong",
  ])
    assert.equal(videoId(u), null);
});
test("blocked nights disallow stays but allow departure", () => {
  const days = {
    "2027-02-27": "available",
    "2027-02-28": "unconfirmed",
    "2027-03-01": "blocked",
  };
  assert.equal(stayRange("2027-02-27", "2027-03-01", days), 2);
  assert.equal(stayRange("2027-02-27", "2027-03-02", days), 0);
  assert.equal(stayRange("2027-02-26", "2027-03-01", days), 0);
});
test("no invented deposit or ambiguous estimate", () => {
  const rate = {
    currency: "KES",
    amount: 500,
    unit: "person",
    kind: "camping",
    guest: "any",
    audience: "any",
  };
  assert.equal(estimate([rate], "", 2, 2), "KES 2,000");
  assert.equal(estimate([rate, rate], "", 2, 2), null);
  assert.equal(estimate([], "", 2, 2), null);
});
