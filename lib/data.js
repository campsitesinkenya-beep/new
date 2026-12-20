import { endpoint, marker, serverKey } from "./public-config.js";
import { createClient } from "@supabase/supabase-js";
const browser = typeof window !== "undefined";
export const db = createClient(endpoint, marker, {
  auth: {
    autoRefreshToken: browser,
    persistSession: browser,
    detectSessionInUrl: browser,
  },
  global: {
    fetch: async (input, init = {}) => {
      const url = new URL(
        typeof input === "string" ? input : input.url || input,
      );
      if (url.origin !== endpoint) throw Error("Unexpected backend");
      const headers = new Headers(init.headers);
      headers.delete("apikey");
      if (headers.get("authorization") === "Bearer " + marker)
        headers.delete("authorization");
      if (browser)
        return fetch("/api/backend" + url.pathname + url.search, {
          ...init,
          headers,
          credentials: "omit",
        });
      headers.set("apikey", serverKey(process.env));
      return fetch(url, {
        ...init,
        headers,
        signal: init.signal || AbortSignal.timeout(20000),
      });
    },
  },
});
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
