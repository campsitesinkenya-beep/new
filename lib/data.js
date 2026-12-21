import { endpoint, marker, serverKey } from "./public-config.js";
import { createClient } from "@supabase/supabase-js";
import { filters, read } from "./basics.js";
import { cached } from "./server-cache.js";
export * from "./basics.js";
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
      return cached(url, { ...init, headers }, () =>
        fetch(url, {
          ...init,
          headers,
          signal: init.signal || AbortSignal.timeout(20000),
        }),
      );
    },
  },
});
// Tells the header and saved camps that someone has just signed in or out.
if (browser)
  db.auth.onAuthStateChange((event) => {
    if (event === "SIGNED_IN") dispatchEvent(new Event("camp-auth"));
  });
export function search(p, lim = 12, off = 0) {
  return read(db.rpc("search_campsites", { p: filters(p), lim, off }));
}
