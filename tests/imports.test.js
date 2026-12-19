import test from "node:test";
import assert from "node:assert/strict";
import { prepare } from "../lib/imports.js";
test("protects existing listings and excludes duplicate or invalid candidates", () => {
  const rows = prepare(
    [
      {
        title: "New Camp",
        placeId: "1",
        location: { lat: 0, lng: 37 },
        status: "published",
        owner_id: "bad",
      },
      { name: "New camp" },
      { name: "Different", place_id: "1" },
      { name: "Nearby", latitude: 0, longitude: 37.0001 },
      { name: "Outside", lat: 54, lng: 2 },
      { name: "Old camp" },
    ],
    [{ name: "Old Camp" }],
  );
  assert.deepEqual(
    rows.map((x) => !!x.reason),
    [false, true, true, true, true, true],
  );
  assert.equal(rows[0].row.status, "draft");
  assert.equal(rows[0].row.owner_id, undefined);
});
