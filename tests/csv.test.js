import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { toCsv } from "../lib/csv.js";

test("CSV export quotes values and blocks formulas", () => {
  const out = toCsv(
    [
      ["Name", (r) => r.name],
      ["Latitude", (r) => r.lat],
    ],
    [
      { name: 'Jo "J", Camp\nTwo', lat: -0.5 },
      { name: "=1+1", lat: null },
      { name: "+254 700 000000" },
    ],
  );
  assert.equal(
    out,
    '\ufeff"Name","Latitude"\r\n"Jo ""J"", Camp\nTwo","-0.5"\r\n"\'=1+1",""\r\n"+254 700 000000",""\r\n',
  );
});
test("every camp description is its own text", () => {
  const rows = JSON.parse(
    readFileSync(
      new URL("../supabase/seed/campsite-descriptions.json", import.meta.url),
    ),
  );
  for (const key of ["slug", "description", "seo_description"])
    assert.equal(new Set(rows.map((r) => r[key])).size, rows.length);
  for (const r of rows) {
    assert.ok(r.description.split(/\s+/).length >= 90, r.slug);
    assert.ok(r.summary.length <= 300 && r.seo_description.length <= 160);
    assert.doesNotMatch(r.description, /put together from public/);
  }
});
