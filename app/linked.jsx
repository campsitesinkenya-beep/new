import { picture, TILE } from "../lib/pictures";
import React from "react";
import { unstable_cache } from "next/cache";
import { artwork, db, read } from "../lib/data";
import { ArrowRight } from "lucide-react";
import { guideArt } from "../lib/art";
import { available } from "../lib/seo";
import {
  recommendations,
  places,
  blocks,
  paragraphs,
  fits,
} from "../lib/linking";
async function all(table, fields, live = false) {
  const out = [];
  for (let i = 0; ; i += 500) {
    let query = db
      .from(table)
      .select(fields)
      .order("slug")
      .range(i, i + 499);
    if (live) query = query.eq("status", "published");
    const rows = await read(query);
    out.push(...rows);
    if (rows.length < 500) return out;
  }
}
const catalog = unstable_cache(
  async () => {
    const tables = {
      destinations: "destinations",
      counties: "counties",
      constituencies: "constituencies",
      "camping-types": "camping_categories",
    };
    const [camps, guides, counts, ...data] = await Promise.all([
      all(
        "campsite_cards",
        "id,slug,name,lat,lng,county,county_slug,constituency,constituency_slug,destination,categories,image",
        true,
      ),
      all("articles", "title,slug,listing_filter,image_url", true),
      read(db.rpc("facet_counts")),
      ...Object.values(tables).map((t) =>
        all(
          t,
          t === "destinations"
            ? "slug,name,campsite_destinations(campsite_id)"
            : "slug,name",
        ),
      ),
    ]);
    const byId = new Map(camps.map((c) => [c.id, c]));
    for (const d of data[0]) {
      for (const r of d.campsite_destinations || []) {
        const camp = byId.get(r.campsite_id);
        if (camp && camp.destination?.slug !== d.slug)
          (camp.otherDestinations ??= []).push({ slug: d.slug, name: d.name });
      }
    }
    const options = Object.keys(tables).flatMap((g, i) =>
      data[i]
        .filter((x) => available(counts, g, x.slug))
        .map((x) => ({
          href: "/" + g + "/" + x.slug,
          name:
            x.name +
            (g === "counties"
              ? " County"
              : g === "constituencies"
                ? " Constituency"
                : ""),
        })),
    );
    return { camps, guides, options };
  },
  ["link-catalog-v3"],
  { revalidate: 300 },
);
function List({ title, items }) {
  if (!items.length) return null;
  return (
    <section className="link-row" data-links={title}>
      <h2>{title}</h2>
      <ul>
        {items.map((x) => (
          <li key={x.href} data-art={x.art ? "" : undefined}>
            <a href={x.href}>
              {x.art && (
                <img
                  {...picture(x.art, TILE)}
                  alt=""
                  width="640"
                  height="424"
                  loading="lazy"
                />
              )}
              <span>
                <b>{x.name}</b>
                {x.note && <small>{x.note}</small>}
              </span>
              {!x.art && <ArrowRight size={16} aria-hidden="true" />}
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}
const campLink = (x) => ({
  href: "/campsites/" + x.slug,
  name: x.name,
  art: x.image?.url || "/county-view-" + artwork(x) + ".webp",
});
export async function CampLinks({ camp }) {
  const { camps, guides } = await catalog();
  const current = camps.find((x) => x.slug === camp.slug) || camp;
  const { nearby, similar } = recommendations(camp, camps);
  const plans = guides
    .filter((g) => fits(current, g.listing_filter))
    .slice(0, 4);
  const used = new Set([
    current.image?.url,
    ...nearby.map((c) => c.image?.url),
    ...similar.map((c) => c.image?.url),
    ...plans.map((g) => g.image_url),
  ]);
  function planCover(guide) {
    if (guide.image_url) return guide.image_url;
    const matches = camps.filter(
      (c) => c.image?.url && !c.image.area && fits(c, guide.listing_filter),
    );
    const pick = matches.find((c) => !used.has(c.image.url)) || matches[0];
    if (!pick) return guideArt(guide.slug);
    used.add(pick.image.url);
    return pick.image.url;
  }
  return (
    <>
      <List
        title="More places like this"
        items={places(current).filter(
          (x) => !/^\/(counties|constituencies)\//.test(x.href),
        )}
      />
      <List
        title="Nearby campsites"
        items={nearby.map((x) => ({
          ...campLink(x),
          note:
            (x.km < 0.1 ? "Under 0.1" : x.km.toFixed(1)) +
            " km in a straight line",
        }))}
      />
      <List
        title="Similar campsites"
        items={similar.map((x) => ({
          ...campLink(x),
          note: [x.county, x.shared[0].name].filter(Boolean).join(" · "),
        }))}
      />
      <List
        title="Plan your stay"
        items={plans.map((g) => ({
          href: "/guides/" + g.slug,
          name: g.title,
          art: planCover(g),
        }))}
      />
    </>
  );
}
export async function AreaLinks({ path }) {
  const { camps } = await catalog();
  const group = path.split("/")[1],
    counts = new Map();
  for (const c of camps) {
    const links = places(c);
    if (!links.some((x) => x.href === path)) continue;
    for (const x of links) {
      if (
        x.href.startsWith("/" + group + "/") ||
        x.href.startsWith("/constituencies/") ||
        (group === "constituencies" && x.href.startsWith("/counties/"))
      )
        continue;
      counts.set(x.href, { ...x, n: (counts.get(x.href)?.n || 0) + 1 });
    }
  }
  return (
    <List
      title="More places to look at"
      items={[...counts.values()].sort((a, b) => b.n - a.n).slice(0, 6)}
    />
  );
}
export async function GuideText({ article, slug }) {
  const { camps, options, guides } = await catalog();
  const allOptions = [
    ...options,
    ...camps.map(campLink),
    ...guides.map((g) => ({ href: "/guides/" + g.slug, name: g.title })),
  ];
  const lines = paragraphs(article.body, allOptions, "/guides/" + slug);
  const used = new Set(lines.flat().map((x) => x.href));
  const inline = (parts) =>
    parts.map(({ text, href }, j) =>
      href ? (
        <a key={j} className="underline" href={href}>
          {text}
        </a>
      ) : (
        text
          .split(/\*\*(.+?)\*\*/)
          .map((x, k) => (k % 2 ? <strong key={j + "-" + k}>{x}</strong> : x))
      ),
    );
  return (
    <>
      {blocks(lines).map(({ kind, id, items }, i) =>
        kind === "h2" ? (
          <h2 key={i} id={id}>
            {items[0][0].text}
          </h2>
        ) : kind === "p" ? (
          <p key={i}>{inline(items[0])}</p>
        ) : (
          React.createElement(
            kind,
            { key: i },
            items.map((x, j) => <li key={j}>{inline(x)}</li>),
          )
        ),
      )}
      <List
        title="Campsites matching this guide"
        items={camps
          .filter((c) => fits(c, article.listing_filter))
          .map(campLink)
          .filter((x) => !used.has(x.href))
          .slice(0, 4)}
      />
    </>
  );
}
