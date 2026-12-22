import test from "node:test";
import assert from "node:assert/strict";
import { inBulk, matchPhotos, report } from "../lib/bulk.js";

test("one refused record does not stop the others", async () => {
  const saved = [];
  const result = await inBulk(["a", "b", "c", "d"], async (ids) => {
    if (ids.includes("c")) throw Error("In use");
    saved.push(...ids);
    return ids;
  });
  assert.deepEqual(result.done.sort(), ["a", "b", "d"]);
  assert.deepEqual(result.failed, [{ id: "c", why: "In use" }]);
  assert.deepEqual(saved, ["a", "b", "d"]);
});
test("records somebody else changed are reported", async () => {
  const result = await inBulk(["a", "b"], async () => ["a"]);
  assert.equal(result.failed[0].id, "b");
  assert.match(
    report(result, "hidden", (id) => id.toUpperCase()),
    /^1 record hidden\. 1 record could not be changed\. B: /,
  );
});
test("long lists go in parts", async () => {
  const sizes = [];
  await inBulk(
    Array.from({ length: 95 }, (_, i) => "x" + i),
    async (ids) => (sizes.push(ids.length), ids),
  );
  assert.deepEqual(sizes, [40, 40, 15]);
});
test("photos find their camp by file name", () => {
  const camps = [{ slug: "mara-camp" }, { slug: "camp-2" }];
  const slugs = matchPhotos(
    ["property/Mara Camp.JPG", "mara-camp-2.webp", "camp-2.png", "other.jpg"],
    camps,
  ).map((c) => c?.slug);
  assert.deepEqual(slugs, ["mara-camp", "mara-camp", "camp-2", undefined]);
});
