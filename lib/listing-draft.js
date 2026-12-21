import { whatsappNumber } from "./stays.js";

export const DRAFT_KEY = "ck-listing-draft-v2";
export const RATE_LABEL = "Standard rate";
export const steps = [
  { key: "camp", label: "Your camp", done: "Tent pitched" },
  { key: "place", label: "Location", done: "On the map" },
  { key: "stay", label: "The stay", done: "Fire lit" },
  { key: "contact", label: "Contact", done: "Lights on" },
  { key: "review", label: "Send off", done: "Sun’s up" },
];
const message = {
  name: "Add your campsite name (3 letters or more)",
  categories: "Pick at least one camping style",
  summary: "Write one line about the camp (10 letters or more)",
  county_id: "Choose a county",
  constituency_id: "Choose a constituency",
  phone: "Add a phone number campers can call",
  business_name: "Add a business or owner name",
};
const needs = [
  ["name", "categories", "summary"],
  ["county_id", "constituency_id"],
  [],
  ["phone", "business_name"],
  [],
];
// Adds up to 100. Required answers carry most of the weight.
const weights = {
  name: 10,
  categories: 9,
  summary: 10,
  description: 8,
  county_id: 10,
  constituency_id: 9,
  town: 3,
  pin: 7,
  amenities: 7,
  activities: 5,
  price_amount: 5,
  max_guests: 3,
  phone: 10,
  business_name: 4,
};
export const tips = [
  ["description", 0, "Describe the camp"],
  ["pin", 1, "Drop a map pin"],
  ["town", 1, "Name the nearest town"],
  ["amenities", 2, "Tick your facilities"],
  ["activities", 2, "Add things to do"],
  ["price_amount", 2, "Add a starting rate"],
  ["max_guests", 2, "Say how many you can host"],
];
const text = (value) => String(value ?? "").trim();
const number = (value) =>
  text(value) !== "" && Number.isFinite(+value) ? +value : null;
const email = (value) => /^[\w.%+-]+@[\w.-]+\.[a-z]{2,}$/i.test(text(value));

export function website(value) {
  const raw = text(value);
  if (!raw) return null;
  try {
    const url = new URL(/^https?:\/\//i.test(raw) ? raw : "https://" + raw);
    return /^https?:$/.test(url.protocol) && url.hostname.includes(".")
      ? url.href
      : null;
  } catch {
    return null;
  }
}
export function pin(v) {
  const lat = number(v.lat),
    lng = number(v.lng);
  return lat !== null &&
    lng !== null &&
    lat >= -5.5 &&
    lat <= 5.8 &&
    lng >= 33.5 &&
    lng <= 42.5
    ? { lat, lng }
    : null;
}
export function filled(key, v) {
  if (key === "pin") return Boolean(pin(v));
  if (key === "name") return text(v.name).length >= 3;
  if (key === "summary") return text(v.summary).length >= 10;
  if (key === "business_name") return text(v[key]).length >= 2;
  if (["price_amount", "max_guests"].includes(key)) return number(v[key]) > 0;
  if (Array.isArray(v[key])) return v[key].length > 0;
  return text(v[key]) !== "";
}
export function progress(v) {
  return Object.entries(weights).reduce(
    (sum, [key, points]) => sum + (filled(key, v) ? points : 0),
    0,
  );
}
export function problems(step, v) {
  const found = {};
  for (const key of needs[step] || [])
    if (!filled(key, v)) found[key] = message[key];
  if (step === 1 && (text(v.lat) || text(v.lng)) && !pin(v))
    found.pin = "That pin is outside Kenya. Check the numbers or clear them.";
  if (step === 2) {
    const guests = number(v.max_guests);
    if (text(v.max_guests) && !(Number.isInteger(guests) && guests > 0))
      found.max_guests = "Use a whole number of guests";
    const rate = number(v.price_amount);
    if (text(v.price_amount) && !(rate > 0 && rate < 1e7))
      found.price_amount = "Enter the rate in shillings, numbers only";
  }
  if (step === 3) {
    if (filled("phone", v) && !/^\+?[0-9 ()-]{9,20}$/.test(text(v.phone)))
      found.phone = "Check this phone number";
    if (text(v.whatsapp) && !whatsappNumber(v.whatsapp))
      found.whatsapp = "Use a full mobile number, like 0712 345 678";
    for (const key of ["public_email", "business_email"])
      if (text(v[key]) && !email(v[key])) found[key] = "Check this email";
    if (text(v.website) && !website(v.website))
      found.website = "Check this web address";
  }
  return found;
}
// The first step that still needs an answer, or the review step.
export function nextStep(v) {
  const step = needs.findIndex((_, i) => Object.keys(problems(i, v)).length);
  return step < 0 ? steps.length - 1 : step;
}
// Columns that are safe to save, even from a half-finished draft.
export function details(v) {
  const place = pin(v),
    guests = number(v.max_guests);
  const out = {
    name: text(v.name).slice(0, 120),
    summary: text(v.summary).slice(0, 300) || null,
    county_id: v.county_id || null,
    constituency_id: (v.county_id && v.constituency_id) || null,
    lat: place?.lat ?? null,
    lng: place?.lng ?? null,
    max_guests: Number.isInteger(guests) && guests > 0 ? guests : null,
    public_email: email(v.public_email) ? text(v.public_email) : null,
    website: website(v.website),
  };
  for (const key of [
    "description",
    "town",
    "address",
    "directions",
    "check_in",
    "check_out",
    "rules",
    "cancellation_policy",
    "phone",
    "whatsapp",
  ])
    out[key] = text(v[key]).slice(0, 6000) || null;
  return out;
}
export function rate(v) {
  const amount = number(v.price_amount);
  return amount > 0 && amount < 1e7
    ? {
        label: RATE_LABEL,
        amount,
        unit: ["person", "tent", "night", "vehicle", "group"].includes(
          v.price_unit,
        )
          ? v.price_unit
          : "person",
      }
    : null;
}
export function fromRow(row, business = {}) {
  const price = (row.campsite_prices || []).find((x) => x.label === RATE_LABEL);
  const out = {};
  for (const key of Object.keys(details({}))) out[key] = row[key] ?? "";
  return {
    ...out,
    ...business,
    categories: (row.campsite_categories || []).map((x) => x.category_id),
    amenities: (row.campsite_amenities || []).map((x) => x.amenity_id),
    activities: (row.campsite_activities || []).map((x) => x.activity_id),
    price_amount: price?.amount ?? "",
    price_unit: price?.unit ?? "person",
  };
}
// Chooses between the copy on this device and the copy in the account.
export function pickDraft(local, cloud) {
  const kept =
    local && Object.values(local.values || {}).some((x) => x?.length);
  if (!cloud) return kept ? local : null;
  if (!kept) return cloud;
  if (local.id && local.id === cloud.id)
    return Date.parse(cloud.savedAt) > Date.parse(local.savedAt)
      ? cloud
      : local;
  return local;
}
