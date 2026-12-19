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
  return result;
}
