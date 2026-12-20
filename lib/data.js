import { createClient } from "@supabase/supabase-js";
export const db = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
);
export async function read(query) {
  const { data, error } = await query;
  if (error) throw Object.assign(Error(error.message), { code: error.code });
  return data;
}
export const categories = [
  "Glamping",
  "Lakeside",
  "Safari tents",
  "Family camps",
  "Mountain",
  "Beach",
  "Overland",
  "Budget",
];
export const slugs = [
  "glamping",
  "lakeside-camping",
  "safari-tented-camps",
  "family-camping",
  "mountain-camping",
  "beach-camping",
  "overland-camping",
  "budget-camping",
];
export function filters(params) {
  const p = {};
  for (const key of "q county constituency type destination activity amenity checkin checkout guests sort family pets accessible max rating lat lng radius".split(
    " ",
  )) {
    const v = params[key];
    if (typeof v !== "string" || !v.trim()) continue;
    if (
      ["guests", "max", "radius", "rating", "lat", "lng"].includes(key) &&
      (!Number.isFinite(+v) || Math.abs(+v) > 10000000)
    )
      continue;
    if (
      key.startsWith("check") &&
      (!/^\d{4}-\d\d-\d\d$/.test(v) ||
        !Number.isFinite(Date.parse(v)) ||
        new Date(v).toISOString().slice(0, 10) !== v)
    )
      continue;
    p[key] = v.trim().slice(0, 100);
  }
  return p;
}
export function search(p, lim = 12, off = 0) {
  return read(db.rpc("search_campsites", { p: filters(p), lim, off }));
}
export function artwork(c) {
  const tags = c.categories.map((t) => t.slug).join(" ");
  return /beach/.test(tags)
    ? 3
    : /lake|river/.test(tags)
      ? 1
      : /forest|mountain/.test(tags)
        ? 2
        : 0;
}
export const today = () =>
  new Intl.DateTimeFormat("sv-SE", { timeZone: "Africa/Nairobi" }).format(
    new Date(),
  );
