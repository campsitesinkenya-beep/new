import { db, read } from "../lib/data";
export const dynamic = "force-dynamic";
export default async function sitemap() {
  const base = process.env.SITE_URL || "http://localhost:3000";
  const result = [
    "",
    "campsites",
    "guides",
    "destinations",
    "camping-types",
    "counties",
    "constituencies",
    "community",
  ].map((path) => ({ url: new URL("/" + path, base).href }));
  for (const [table, path] of [
    ["campsites", "campsites"],
    ["articles", "guides"],
    ["counties", "counties"],

    ["destinations", "destinations"],
    ["camping_categories", "camping-types"],
  ]) {
    let query = db.from(table).select("slug");
    if (["articles", "campsites"].includes(table))
      query = query.eq("status", "published");
    for (const row of await read(query))
      result.push({ url: new URL("/" + path + "/" + row.slug, base).href });
  }
  const live = await read(
    db
      .from("campsite_cards")
      .select("constituency_slug")
      .eq("status", "published")
      .not("constituency_slug", "is", null),
  );
  for (const slug of new Set(live.map((c) => c.constituency_slug)))
    result.push({ url: new URL("/constituencies/" + slug, base).href });
  return result;
}
