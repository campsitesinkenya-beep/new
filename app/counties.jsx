import {
  Map as MapIcon,
  MapPin,
  ArrowRight,
  ArrowLeft,
  X,
  SearchX,
  TentTree,
  Compass,
} from "lucide-react";
import { db, read, search, filters } from "../lib/data";
import { CountyList, CountyFilters, CountySort } from "./county-controls";
import { AreaLinks } from "./linked";

function scene(id) {
  if ([1, 2, 3, 5].includes(id)) return 3;
  if ([4, 21, 23, 30, 32, 40, 41, 42, 43, 44].includes(id)) return 1;
  if (
    [
      6, 12, 13, 14, 18, 19, 20, 22, 26, 27, 28, 29, 35, 36, 37, 38, 39, 45, 46,
    ].includes(id)
  )
    return 2;
  return 0;
}
function Cover({ id, title, subtitle, href }) {
  return (
    <div className="county-cover">
      <img
        src={id === 21 ? "/sagana.webp" : "/camp-" + scene(id) + ".webp"}
        alt=""
        fetchPriority="high"
      />
      <div>
        <span>
          <Compass size={16} /> Explore Kenya
        </span>
        <h1>{title}</h1>
        <p>{subtitle}</p>
      </div>
      <a href={href}>
        <MapIcon size={18} />
        Map view
      </a>
    </div>
  );
}
export async function Counties({ rows }) {
  const counts = await read(db.rpc("facet_counts"));
  return (
    <main className="county-page">
      <Cover
        title="Camping by county"
        subtitle={rows.length + " counties · " + counts.total + " campsites"}
        href="/map"
      />
      <CountyList
        rows={rows.map(({ name, slug, id }) => ({
          name,
          slug,
          scene: scene(id),
          total: counts.counties?.[slug] || 0,
        }))}
      />
    </main>
  );
}
function choices(camps, key) {
  const options = new Map();
  for (const site of camps)
    for (const { name, slug } of site[key] || []) {
      const old = options.get(slug);
      options.set(slug, { name, slug, count: (old?.count || 0) + 1 });
    }
  return [...options.values()].sort(
    (a, b) => b.count - a.count || a.name.localeCompare(b.name),
  );
}
export async function County({ county, p, places, guides, Cards }) {
  const { name, slug, id } = county,
    base = "/counties/" + slug;
  const params = filters(p);
  delete params.county;
  const offset =
    /^\d+$/.test(p.offset) &&
    Number(p.offset) <= 100000 &&
    Number(p.offset) % 12 === 0
      ? Number(p.offset)
      : 0;
  const [data, camps] = await Promise.all([
    search({ ...params, county: slug }, 12, offset),
    read(
      db
        .from("campsite_cards")
        .select("categories,amenities,activities")
        .eq("county_slug", slug)
        .eq("status", "published"),
    ),
  ]);
  const options = {
    type: choices(camps, "categories"),
    activity: choices(camps, "activities"),
    amenity: choices(camps, "amenities"),
    constituency: places,
  };
  const link = (values) => {
    const q = new URLSearchParams(
      Object.entries(values).filter(([, value]) => value),
    );
    return base + (q.size ? "?" + q : "") + "#stays";
  };
  const chips = Object.entries(params)
    .filter(([k]) => !["sort", "lng", "radius"].includes(k))
    .map(([k, v]) => {
      const next = { ...params };
      delete next[k];
      if (k === "lat") {
        delete next.lng;
        delete next.radius;
      }
      if (k === "checkin") delete next.checkout;
      const labels = {
        q: "Search · " + v,
        checkin: "From " + v,
        checkout: "To " + v,
        guests: v + " guests",
        max: "Up to KSh " + v,
        rating: v + "+ stars",
        pets: "Pets allowed",
        family: "Family friendly",
        accessible: "Accessible",
        lat: "Nearby",
      };
      return {
        key: k,
        text: labels[k] || options[k]?.find((x) => x.slug === v)?.name || v,
        href: link(next),
      };
    });
  const popularStyles = options.type.slice(0, 5);
  const map = "/map?" + new URLSearchParams({ ...params, county: slug });
  return (
    <main className="county-page">
      <Cover
        id={id}
        title={"Camping in " + name + " County"}
        subtitle={
          camps.length +
          " " +
          (camps.length === 1 ? "campsite" : "campsites") +
          " · " +
          places.length +
          " constituencies"
        }
        href={map}
      />
      {county.intro && <p className="county-intro">{county.intro}</p>}
      {camps.length > 0 ? (
        <div className="county-catalog" id="stays">
          <CountyFilters
            options={options}
            params={params}
            base={base}
            count={chips.length}
          />
          <h2 className="county-total" data-results={data.total}>
            {data.total} {data.total === 1 ? "campsite" : "campsites"}
          </h2>
          <CountySort params={params} base={base} />
          <div className="county-matches">
            {popularStyles.length > 0 && (
              <nav
                className="county-style-nav"
                aria-label="Popular camping styles"
              >
                <a
                  href={link({ ...params, type: "" })}
                  aria-current={!params.type ? "true" : undefined}
                >
                  All styles
                </a>
                {popularStyles.map(({ slug, name }) => (
                  <a
                    key={slug}
                    href={link({ ...params, type: slug })}
                    aria-current={params.type === slug ? "true" : undefined}
                  >
                    {name}
                  </a>
                ))}
              </nav>
            )}
            {chips.length > 0 && (
              <div className="county-chips">
                {chips.map((x) => (
                  <a key={x.key} href={x.href} aria-label={"Remove " + x.text}>
                    {x.text}
                    <X size={14} />
                  </a>
                ))}
                <a href={base + "#stays"}>Clear all</a>
              </div>
            )}
            {params.checkin && (
              <p>
                Blocked dates are excluded. Confirm availability with the host.
              </p>
            )}
            {data.items.length ? (
              <Cards items={data.items} p={params} countyView />
            ) : (
              <div className="county-empty">
                <SearchX size={32} />
                <h2>
                  {offset
                    ? "No more results on this page"
                    : "No camps match these filters"}
                </h2>
                <a href={offset ? link(params) : base + "#stays"}>
                  {offset
                    ? "Back to the first page"
                    : "Show all camps in " + name}{" "}
                  →
                </a>
              </div>
            )}
            {(offset > 0 || data.total > 12) && (
              <div className="county-pagination">
                {offset > 0 && (
                  <a
                    href={link(
                      offset === 12
                        ? params
                        : { ...params, offset: offset - 12 },
                    )}
                  >
                    <ArrowLeft size={16} />
                    Previous
                  </a>
                )}
                {offset < data.total && (
                  <span>
                    Page {1 + offset / 12} of {Math.ceil(data.total / 12)}
                  </span>
                )}
                {offset + 12 < data.total && (
                  <a href={link({ ...params, offset: offset + 12 })}>
                    Next
                    <ArrowRight size={16} />
                  </a>
                )}
              </div>
            )}
          </div>
        </div>
      ) : (
        <section className="county-empty">
          <TentTree size={36} />
          <h2>No camps listed in {name} yet</h2>
          <p>Explore the Kenya map or add your campsite to this county.</p>
          <a href="/map">Explore Kenya</a> ·{" "}
          <a href="/host">List your campsite</a>
        </section>
      )}
      <section className="county-local">
        <h2>Explore {name} by constituency</h2>
        <div>
          {places.map((x) => (
            <a key={x.slug} href={"/constituencies/" + x.slug}>
              <MapPin size={15} />
              {x.name}
            </a>
          ))}
        </div>
      </section>
      {guides.length > 0 && (
        <section className="county-local">
          <h2>Camping guides</h2>
          <div>
            {guides.map((g) => (
              <a key={g.slug} href={"/guides/" + g.slug}>
                {g.title}
                <ArrowRight size={16} />
              </a>
            ))}
          </div>
        </section>
      )}
      <AreaLinks path={base} />
      <a className="county-all" href="/counties">
        <ArrowLeft size={17} />
        All counties
      </a>
    </main>
  );
}
