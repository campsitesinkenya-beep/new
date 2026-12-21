import test from "node:test";
import assert from "node:assert/strict";
import { item, line } from "../lib/llms.js";
import { counties, guides, places, styles } from "../lib/menu.js";
import { placePhoto } from "../lib/places.js";

test("llms.txt entries stay on one tidy line", () => {
  assert.equal(line(" River\n camp [new] "), "River camp new");
  assert.equal(
    item("A]\ncamp", "https://x.test/a", "By the\n\nriver"),
    "- [A camp](https://x.test/a): By the river",
  );
  assert.equal(item("A", "https://x.test/a"), "- [A](https://x.test/a)");
});
test("menu links are unique and every place has a photo", () => {
  for (const list of [styles, places, counties, guides])
    assert.equal(new Set(list.map((x) => x[1])).size, list.length);
  for (const [, slug] of places) assert.ok(placePhoto(slug), slug);
});
