// Keeps public answers from the database in memory, so most visitors do not
// wait for them. After a minute the old answer is still sent straight away and
// a new one is fetched behind the scenes.
const FRESH = 60_000,
  KEEP = 6 * 3_600_000,
  ROOM = 40_000_000;
const lookups =
  /^\/rest\/v1\/rpc\/(facet_counts|popular_places|search_campsites|ck_benefits)$/;
// Pages and the /api/backend route may load this file twice in one server.
const store = (globalThis.campCache ??= {
  items: new Map(),
  busy: new Map(),
  size: 0,
  turn: 0,
});
export function cacheable(url, { method = "GET", headers }) {
  if (typeof window !== "undefined") return false;
  if (new Headers(headers).has("authorization")) return false;
  const { pathname, searchParams } = new URL(url);
  return method === "GET" || method === "HEAD"
    ? pathname.startsWith("/rest/v1/") &&
        !pathname.includes("/rpc/") &&
        // The health check must reach the database itself.
        !(pathname.endsWith("/counties") && searchParams.get("select") === "id")
    : method === "POST" && lookups.test(pathname);
}
export function forget() {
  store.items.clear();
  store.size = 0;
  store.turn++;
}
const reply = ({ body, status, headers }) =>
  new Response(body, { status, headers });
export async function cached(url, init, load, now = Date.now) {
  if (!cacheable(url, init)) return load();
  const headers = new Headers(init.headers);
  const key = [
    init.method || "GET",
    url,
    init.body || "",
    ...["accept", "prefer", "range"].map((h) => headers.get(h) || ""),
  ].join("\n");
  const old = store.items.get(key);
  const age = old ? now() - old.at : Infinity;
  if (age < FRESH) return reply(old);
  let next = store.busy.get(key);
  if (!next) {
    const turn = store.turn;
    next = (async () => {
      const response = await load();
      const item = {
        at: now(),
        status: response.status,
        headers: [...response.headers].filter(([k]) =>
          /^(content-type|content-range|preference-applied)$/.test(k),
        ),
        body: init.method === "HEAD" ? null : await response.text(),
      };
      if (response.ok && turn === store.turn) {
        const before = store.items.get(key);
        store.size += (item.body?.length || 0) - (before?.body?.length || 0);
        store.items.delete(key);
        store.items.set(key, item);
        for (const [k, v] of store.items) {
          if (store.size < ROOM && store.items.size < 2000) break;
          store.size -= v.body?.length || 0;
          store.items.delete(k);
        }
      }
      return item;
    })().finally(() => store.busy.delete(key));
    store.busy.set(key, next);
  }
  if (age < KEEP) {
    next.catch(() => {});
    return reply(old);
  }
  return reply(await next);
}
// A saved change to anything the public can see empties the memory.
const shown =
  /^\/rest\/v1\/(campsite|accommodation_types|articles|article_categories|faqs|site_settings|destinations|counties|constituencies|camping_categories|activities|amenities|badges|reviews|review_|group_links|ck_videos|ck_redirects|shop_|rpc\/(shop_set|decide_|ck_settle|ck_refund|set_user_suspended|ck_attach))/;
// Orders also change the stock that shoppers see, signed in or not.
const sale = /^\/rest\/v1\/rpc\/shop_(place_order|cancel)$/;
export function changed(method, path, signedIn, ok) {
  if (!ok || ["GET", "HEAD"].includes(method)) return;
  if (sale.test(path) || (signedIn && shown.test(path))) forget();
}
