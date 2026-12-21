import test from "node:test";
import assert from "node:assert/strict";
import { direction } from "../lib/scroll.js";

test("bars hide on the way down and return on the way up", () => {
  assert.deepEqual(direction(300, 100, "up", 2000), ["down", 300]);
  assert.deepEqual(direction(250, 300, "down", 2000), ["up", 250]);
});
test("small shakes add up instead of being lost", () => {
  assert.deepEqual(direction(306, 300, "up", 2000), ["up", 300]);
  assert.deepEqual(direction(312, 300, "up", 2000), ["down", 312]);
});
test("bars show at the top and stay put through the bounce at the end", () => {
  assert.deepEqual(direction(20, 300, "down", 2000), ["up", 20]);
  assert.deepEqual(direction(-40, 0, "up", 2000), ["up", 0]);
  assert.deepEqual(direction(2060, 2000, "down", 2000), ["down", 2000]);
  assert.deepEqual(direction(2000, 2000, "down", 2000), ["down", 2000]);
});
