import { db, read } from "./data.js";
import { shopData } from "./shop-data.js";
import { available, groups, origin, xml } from "./seo.js";
// The shop is listed once it is open.
async function shopPaths() {
  const { products, categories, shop } = await shopData();
  if (!shop.open) return [];
  return [
    "/shop",
    "/shop/delivery",
    "/shop/returns",
    ...categories.map((c) => "/shop/category/" + c.slug),
    ...products.map((p) => ({
      loc: "/shop/" + p.slug,
      lastmod: p.updated_at,
    })),
  ];
}
async function paths(key, counts) {
  if (key === "pages")
    return [
      "/",
      "/map",
      "/host",
      "/claim",
      "/pricing",
      "/brand",
      "/privacy",
      "/terms",
      ...groups.slice(1).map((k) => "/" + k),
      ...(await shopPaths()),
    ];
  const table =
    { guides: "articles", "camping-types": "camping_categories" }[key] || key;
  const published = ["guides", "campsites"].includes(key),
    links = [];
  for (let start = 0; ; start += 500) {
    let query = db
      .from(table)
      .select(published ? "slug,updated_at" : "slug")
      .order("slug")
      .range(start, start + 499);
    if (published) query = query.eq("status", "published");
    const rows = await read(query);
    for (const { slug, updated_at } of rows)
      if (published || available(counts, key, slug))
        links.push({
          loc: "/" + key + "/" + encodeURIComponent(slug),
          lastmod: updated_at,
        });
    if (rows.length < 500) return links;
  }
}
export async function sitemap(key) {
  const base = origin();
  if (!base)
    return new Response("Production SITE_URL required", { status: 503 });
  const counts = await read(db.rpc("facet_counts"));
  const entries = key
    ? await paths(key, counts)
    : groups
        .filter(
          (g) =>
            ["pages", "guides", "campsites"].includes(g) ||
            Object.keys(counts[g === "camping-types" ? "categories" : g] || {})
              .length,
        )
        .map((g) => "/sitemap-" + g + ".xml");
  return new Response(
    xml(
      entries.map((p) =>
        typeof p === "string" ? base + p : { ...p, loc: base + p.loc },
      ),
      !key,
    ),
    {
      headers: {
        "Content-Type": "application/xml; charset=utf-8",
        "Cache-Control": "public, max-age=300, s-maxage=900",
      },
    },
  );
}
