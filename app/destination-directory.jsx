import { CARD, picture } from "../lib/pictures";
import Link from "next/link";
import Pagination from "./pagination";
import { placePhoto } from "../lib/places";
import { PlaceCredit } from "./place-credit";
import { pageHref, pageOffset, PAGE_SIZE } from "../lib/pagination";
import {
  ArrowRight,
  Map as MapIcon,
  MapPin,
  Search,
  SearchX,
} from "lucide-react";

const kinds = {
  lake: ["Lakes", 1],
  mountain: ["Mountains", 2],
  beach: ["Beaches", 3],
  forest: ["Forests", 2],
  park: ["Parks", 0],
  reserve: ["Reserves", 0],
  town: ["Towns", 0],
  area: ["Areas", 0],
};
const highlight = [
  "lake-naivasha",
  "maasai-mara",
  "mount-kenya",
  "diani",
  "sagana",
];
const priority = (slug) =>
  highlight.includes(slug) ? highlight.indexOf(slug) : highlight.length;

export default function Destinations({ rows, counts, params }) {
  const q = typeof params.q === "string" ? params.q.trim().slice(0, 100) : "";
  const kind =
    typeof params.kind === "string" && Object.hasOwn(kinds, params.kind)
      ? params.kind
      : "";
  const term = q.toLowerCase();
  const offset = pageOffset(params.offset);
  const query = { ...(q ? { q } : {}), ...(kind ? { kind } : {}) };
  const kindHref = (value) =>
    pageHref(
      "/destinations",
      1,
      { ...(q ? { q } : {}), ...(value ? { kind: value } : {}) },
      "#places",
    );
  const results = rows
    .filter(
      (row) =>
        (!kind || row.kind === kind) &&
        [row.name, row.counties?.name, row.slug].some((value) =>
          value?.toLowerCase().includes(term),
        ),
    )
    .sort(
      (a, b) =>
        priority(a.slug) - priority(b.slug) ||
        Number(b.is_popular) - Number(a.is_popular) ||
        a.name.localeCompare(b.name),
    );

  return (
    <main className="county-page explore-page destination-page">
      <section className="county-cover explore-cover">
        <img {...picture("/county-view-1.webp")} alt="" fetchPriority="high" />
        <div>
          <span>
            <MapPin size={16} /> Find camps
          </span>
          <h1>Camping destinations in Kenya</h1>
          <p>
            Plan a weekend by a lake, a beach trip or a few days in the hills.
          </p>
        </div>
        <a href="/map">
          <MapIcon size={18} /> View campsite map
        </a>
      </section>
      <section className="destination-results" id="places">
        <div className="destination-tools">
          <h2 aria-live="polite">
            {results.length}{" "}
            {results.length === 1 ? "destination" : "destinations"}
          </h2>
          <form className="destination-form" action="/destinations#places">
            {kind && <input type="hidden" name="kind" value={kind} />}
            <label className="destination-search">
              <Search size={18} aria-hidden="true" />
              <input
                type="search"
                name="q"
                defaultValue={q}
                maxLength={100}
                aria-label="Search destinations"
                placeholder="Search by destination or county…"
              />
            </label>
            <button type="submit" className="btn">
              Search
            </button>
          </form>
        </div>
        <div
          className="destination-kinds"
          role="group"
          aria-label="Destination type"
        >
          <a href={kindHref("")} aria-current={!kind ? "true" : undefined}>
            All places
          </a>
          {Object.entries(kinds)
            .filter(([key]) => rows.some((row) => row.kind === key))
            .map(([key, [label]]) => (
              <a
                href={kindHref(key)}
                key={key}
                aria-current={key === kind ? "true" : undefined}
              >
                {label}
              </a>
            ))}
        </div>
        {results.length > offset ? (
          <div className="destination-grid">
            {results
              .slice(offset, offset + PAGE_SIZE)
              .map(({ slug, name, kind, intro, image_url, counties }) => {
                const [label, scene] = kinds[kind] || kinds.area;
                const photo = /^https:\/\//i.test(image_url || "");
                const licensed = photo ? null : placePhoto(slug, 960);
                const count = counts[slug] || 0;
                return (
                  <article className="destination-card" key={slug}>
                    <Link prefetch={false} href={"/destinations/" + slug}>
                      <div className="destination-art">
                        <img
                          {...picture(
                            photo
                              ? image_url
                              : licensed?.url ||
                                  "/county-view-" + scene + ".webp",
                            CARD,
                          )}
                          width="640"
                          height="340"
                          loading="lazy"
                          alt={licensed?.alt || ""}
                        />
                        {!photo && !licensed && <small>Illustration</small>}
                      </div>
                      <div className="destination-copy">
                        <span className="destination-place">
                          <MapPin size={15} />
                          {counties?.name || label}
                        </span>
                        <h3>{name}</h3>
                        {intro && <p>{intro}</p>}
                        <div className="destination-card-bottom">
                          <span>
                            {count
                              ? count +
                                (count === 1 ? " campsite" : " campsites")
                              : "See the area"}
                          </span>
                          <span className="btn" aria-label={"Explore " + name}>
                            Explore <ArrowRight size={16} />
                          </span>
                        </div>
                      </div>
                    </Link>
                    {licensed && <PlaceCredit photo={licensed} />}
                  </article>
                );
              })}
          </div>
        ) : (
          <div className="county-empty">
            <SearchX size={32} />
            <h3>
              {offset
                ? "No destinations on this page"
                : "No destinations match your search"}
            </h3>
            <a
              className="btn"
              href={
                offset
                  ? pageHref("/destinations", 1, query, "#places")
                  : "/destinations#places"
              }
            >
              {offset ? "Back to the first page" : "Clear filters"}
            </a>
          </div>
        )}
        {results.length > offset && (
          <Pagination
            path="/destinations"
            offset={offset}
            total={results.length}
            params={query}
            anchor="#places"
          />
        )}
      </section>
    </main>
  );
}
