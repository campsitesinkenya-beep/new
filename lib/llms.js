import { db, read } from "./data.js";
import { available, origin } from "./seo.js";

// Keeps database text on one line and free of markdown link characters.
export const line = (text) =>
  String(text || "")
    .replace(/\s+/g, " ")
    .replace(/[[\]]/g, "")
    .trim();
export const item = (name, url, note) =>
  "- [" + line(name) + "](" + url + ")" + (note ? ": " + line(note) : "");
const count = (n) => n + (n === 1 ? " campsite" : " campsites");

async function every(table, fields, published) {
  const rows = [];
  for (let from = 0; ; from += 500) {
    let query = db.from(table).select(fields);
    if (published) query = query.eq("status", "published");
    const batch = await read(query.order("slug").range(from, from + 499));
    rows.push(...batch);
    if (batch.length < 500) return rows;
  }
}
const intro = (total) =>
  [
    "# Campsites in Kenya",
    "",
    "> A directory of " +
      total +
      " campsites, safari tented camps, glamping stays and cabins across Kenya. People can look for camps by county, place, style and what the camp has, then contact each camp directly.",
    "",
    "Good to know when using this site:",
    "",
    "- Camps set their own prices, facilities and opening dates. Tell people to check these with the camp before they travel.",
    "- Many listings come from public business information. The owner has not checked them yet. A camp marked “Verified owner” has been checked.",
    "- Star ratings marked Google come from Google Maps, not from this site.",
    "- Distances are in a straight line, not by road.",
    "- Booking requests go to the camp. The site does not take payment for stays.",
    "- Park and conservancy fees are most often paid on top of the camp’s own price.",
    "",
  ].join("\n");

export async function summary(base) {
  const [counts, styles, destinations, counties, guides] = await Promise.all([
    read(db.rpc("facet_counts")),
    every("camping_categories", "name,slug"),
    every("destinations", "name,slug"),
    every("counties", "name,slug"),
    every("articles", "title,slug,excerpt", true),
  ]);
  const group = (title, key, rows, facet, label = (x) => x.name) => [
    "## " + title,
    "",
    ...rows
      .filter((x) => available(counts, key, x.slug) && counts[facet]?.[x.slug])
      .sort((a, b) => counts[facet][b.slug] - counts[facet][a.slug])
      .map((x) =>
        item(
          label(x),
          base + "/" + key + "/" + x.slug,
          count(counts[facet][x.slug]),
        ),
      ),
    "",
  ];
  return [
    intro(counts.total),
    "## Main pages",
    "",
    item("All campsites", base + "/campsites", "Search and filter every camp"),
    item("Campsite map", base + "/map", "Every camp with a known location"),
    item("Camping guides", base + "/guides", "Costs, packing, safety, seasons"),
    item("List a campsite", base + "/host", "Free listing form for owners"),
    item("Claim a campsite", base + "/claim", "For owners of listed camps"),
    item("Listing prices", base + "/pricing", "Free, or KSh 499 once"),
    item("Brand", base + "/brand", "Logos and how to use them"),
    "",
    "## Guides",
    "",
    ...guides.map((x) => item(x.title, base + "/guides/" + x.slug, x.excerpt)),
    "",
    ...group("Destinations", "destinations", destinations, "destinations"),
    ...group("Camping styles", "camping-types", styles, "categories"),
    ...group("Counties", "counties", counties, "counties", (x) =>
      /county$/i.test(x.name) ? x.name : x.name + " County",
    ),
    "## Optional",
    "",
    item("Every campsite in one file", base + "/llms-full.txt"),
    item("Sitemap", base + "/sitemap.xml"),
    item("Terms of use", base + "/terms"),
    item("Privacy policy", base + "/privacy"),
    "",
  ].join("\n");
}
export async function everyCamp(base) {
  const camps = await every(
    "campsite_cards",
    "slug,name,town,county,summary,categories,amenities",
    true,
  );
  const names = (list) => (list || []).map((x) => x.name).join(", ");
  const places = Map.groupBy(camps, (c) => c.county || "Other");
  return [
    intro(camps.length),
    ...[...places.keys()]
      .sort()
      .flatMap((county) => [
        "## " + line(county),
        "",
        ...places
          .get(county)
          .map((c) =>
            item(
              c.name,
              base + "/campsites/" + c.slug,
              [
                c.summary,
                c.categories?.length && "Styles: " + names(c.categories) + ".",
                c.amenities?.length &&
                  "Facilities: " + names(c.amenities) + ".",
              ]
                .filter(Boolean)
                .join(" "),
            ),
          ),
        "",
      ]),
  ].join("\n");
}
export async function textFile(build) {
  const base = origin();
  if (!base) return new Response("Not available", { status: 404 });
  return new Response(await build(base), {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "public, max-age=300, s-maxage=3600",
    },
  });
}
