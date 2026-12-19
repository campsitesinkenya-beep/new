import test from "node:test";
import assert from "node:assert/strict";
process.env.NEXT_PUBLIC_SUPABASE_URL ||= "https://example.supabase.co";
process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||= "test";
const { filters, artwork, slugs, categories } = await import("../lib/data.js");
test("only supported filters survive", () =>
  assert.deepEqual(
    filters({ q: " Mara ", guests: "2", status: "pending", max: "no" }),
    { q: "Mara", guests: "2" },
  ));
test("rejects invalid dates", () =>
  assert.deepEqual(filters({ checkin: "2027-02-29", checkout: "2027-03-02" }), {
    checkout: "2027-03-02",
  }));
test("category artwork matches the chips", () => {
  assert.equal(categories.length, slugs.length);
  assert.equal(artwork({ categories: [{ slug: slugs[5] }] }), 3);
});
