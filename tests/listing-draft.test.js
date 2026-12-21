import test from "node:test";
import assert from "node:assert/strict";
import {
  details,
  fromRow,
  nextStep,
  pickDraft,
  problems,
  progress,
  rate,
  website,
} from "../lib/listing-draft.js";

const full = {
  name: "Acacia Bend",
  categories: ["a"],
  summary: "River pitches",
  description: "Quiet",
  county_id: "21",
  constituency_id: "210",
  town: "Sagana",
  lat: "-0.67",
  lng: "37.19",
  amenities: ["b"],
  activities: ["c"],
  price_amount: "1500",
  max_guests: "20",
  phone: "0712345678",
  business_name: "Acacia Ltd",
};
test("listing progress runs from 0 to 100", () => {
  assert.equal(progress({}), 0);
  assert.equal(progress(full), 100);
});
test("resumes at the first step that needs an answer", () => {
  assert.equal(nextStep({}), 0);
  assert.equal(nextStep({ ...full, county_id: "" }), 1);
  assert.equal(nextStep({ ...full, max_guests: "2.5" }), 2);
  assert.equal(nextStep({ ...full, phone: "12" }), 3);
  assert.equal(nextStep(full), 4);
});
test("rejects pins outside Kenya", () => {
  assert.ok(problems(1, { ...full, lat: "51.5" }).pin);
  assert.ok(problems(1, { ...full, lng: "" }).pin);
  assert.ok(!problems(1, { ...full, lat: "", lng: "" }).pin);
});
test("half-finished answers never reach a database column", () => {
  const row = details({
    name: " Acacia ",
    lat: "9",
    lng: "37",
    max_guests: "many",
    public_email: "nope",
    website: "javascript:alert(1)",
    constituency_id: "5",
  });
  assert.equal(row.name, "Acacia");
  for (const key of [
    "lat",
    "lng",
    "max_guests",
    "public_email",
    "website",
    "constituency_id",
  ])
    assert.equal(row[key], null, key);
});
test("tidies website addresses", () => {
  assert.equal(website("camp.co.ke"), "https://camp.co.ke/");
  assert.equal(website("not a site"), null);
});
test("rate needs a positive amount", () => {
  assert.equal(rate({ price_amount: "0" }), null);
  assert.equal(rate({ price_amount: "1500", price_unit: "tent" }).unit, "tent");
});
test("keeps the newest copy of the same draft", () => {
  const values = { name: "Camp" };
  const device = { id: "1", savedAt: "2026-12-21T10:00:00Z", values };
  const cloud = { id: "1", savedAt: "2026-12-21T11:00:00Z", values };
  assert.equal(pickDraft(device, cloud), cloud);
  assert.equal(pickDraft({ ...device, savedAt: "2026-12-22" }, cloud).id, "1");
  assert.equal(pickDraft({ values }, cloud).id, undefined);
  assert.equal(pickDraft({ values: {} }, cloud), cloud);
  assert.equal(pickDraft(null, undefined), null);
});
test("restores an account draft", () => {
  const v = fromRow({
    name: "Camp",
    campsite_categories: [{ category_id: "x" }],
    campsite_prices: [{ label: "Standard rate", amount: 900, unit: "tent" }],
  });
  assert.deepEqual(v.categories, ["x"]);
  assert.equal(v.price_amount, 900);
});
