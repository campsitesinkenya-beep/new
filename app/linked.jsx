import { CARD, picture, TILE } from "../lib/pictures";
import React from "react";
import { unstable_cache } from "next/cache";
import { artwork, db, read } from "../lib/data";
import { ArrowRight, MapPin, Navigation, Star } from "lucide-react";
import { guideArt } from "../lib/art";
import { CampIcon } from "./icons";
import Rail from "./rail";
import "./rail.css";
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
        "id,slug,name,lat,lng,county,county_slug,constituency,constituency_slug,destination,categories,town,image,google_rating",
        true,
      ),
      all("articles", "title,slug,excerpt,listing_filter,image_url", true),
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
  ["link-catalog-v4"],
  { revalidate: 300 },
);
function List({ title, items }) {
  if (!items.length) return null;
  return (
    <section className="link-row" data-links={title}>
      <h2>{title}</h2>
      <ul>
        {items.map((x) => (
          <li key={x.href}>
            <a href={x.href}>
              <b>{x.name}</b>
              <ArrowRight size={16} aria-hidden="true" />
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}
const campLink = (x) => ({ href: "/campsites/" + x.slug, name: x.name });
// Camps without a photo take turns with our own drawings, so two cards side
// by side do not look the same.
const drawings = ["county-view", "area", "camp"];
function CampRow({ title, intro, camps, pill }) {
  if (!camps.length) return null;
  let turn = 0;
  return (
    <Rail title={title} intro={intro}>
      {camps.map((x) => {
        const url =
          x.image?.url ||
          "/" + drawings[turn++ % drawings.length] + "-" + artwork(x) + ".webp";
        return (
          <li key={x.slug}>
            <a className="rail-card" href={"/campsites/" + x.slug}>
              <span className="rail-photo">
                <img
                  {...picture(url, CARD)}
                  alt=""
                  width="640"
                  height="464"
                  loading="lazy"
                  decoding="async"
                />
                {pill(x)}
                {!x.image?.url && <small>Illustration</small>}
                {x.image?.area && <small>Area photo</small>}
              </span>
              <span className="rail-copy">
                <b>{x.name}</b>
                <span>
                  <MapPin size={15} aria-hidden="true" />
                  {[...new Set([x.town, x.county])].filter(Boolean).join(", ")}
                </span>
                <span className="rail-foot">
                  {x.google_rating > 0 ? (
                    <span>
                      <Star
                        size={15}
                        fill="#ffb339"
                        color="#bb6507"
                        aria-hidden="true"
                      />
                      {x.google_rating} on Google
                    </span>
                  ) : (
                    <span>See this camp</span>
                  )}
                  <ArrowRight size={17} aria-hidden="true" />
                </span>
              </span>
            </a>
          </li>
        );
      })}
    </Rail>
  );
}
const typePill = (type) =>
  type && (
    <span>
      <CampIcon slug={type.slug} size={16} />
      {type.name}
    </span>
  );
const km = (x) =>
  x.km < 1
    ? "Less than 1 km away"
    : (x.km < 10 ? x.km.toFixed(1) : Math.round(x.km)) + " km away";
function GuideRow({ guides, cover }) {
  if (!guides.length) return null;
  const used = [];
  return (
    <section className="read-row" data-links="Guides for your trip">
      <h2>Guides for your trip</h2>
      <ul>
        {guides.map((g, i) => {
          const photo = cover(g);
          let art = photo || guideArt(g.slug);
          if (!photo && used.includes(art)) art = "/area-" + (i % 4) + ".webp";
          used.push(art);
          return (
            <li key={g.slug}>
              <a href={"/guides/" + g.slug}>
                <img
                  {...picture(art, TILE)}
                  alt=""
                  width="640"
                  height="424"
                  loading="lazy"
                />
                <span>
                  <b>{g.title}</b>
                  {g.excerpt && <small>{g.excerpt}</small>}
                  <em>
                    Read guide <ArrowRight size={16} aria-hidden="true" />
                  </em>
                </span>
              </a>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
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
  // A guide shows its own photo, or one from a camp it is about.
  function guideCover(guide) {
    if (guide.image_url) return guide.image_url;
    const matches = camps.filter(
      (c) => c.image?.url && !c.image.area && fits(c, guide.listing_filter),
    );
    const pick = matches.find((c) => !used.has(c.image.url)) || matches[0];
    if (!pick) return null;
    used.add(pick.image.url);
    return pick.image.url;
  }
  return (
    <>
      <CampRow
        title="Nearby campsites"
        intro={"Close to " + camp.name + ", measured in a straight line."}
        camps={nearby}
        pill={(x) => (
          <span>
            <Navigation size={14} aria-hidden="true" />
            {km(x)}
          </span>
        )}
      />
      <CampRow
        title="Similar campsites"
        intro="The same kind of camping in other places."
        camps={similar}
        pill={(x) => typePill(x.shared[0])}
      />
      <GuideRow guides={plans} cover={guideCover} />
      <List
        title="More places like this"
        items={places(current).filter(
          (x) => !/^\/(counties|constituencies)\//.test(x.href),
        )}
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
      <CampRow
        title="Campsites matching this guide"
        camps={camps
          .filter((c) => fits(c, article.listing_filter))
          .filter((c) => !used.has("/campsites/" + c.slug))
          .slice(0, 4)}
        pill={(x) => typePill(x.categories[0])}
      />
    </>
  );
}
