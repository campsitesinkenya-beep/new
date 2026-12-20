"use client";

import { useState } from "react";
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

export default function Destinations({ rows, counts }) {
  const [query, setQuery] = useState("");
  const [kind, setKind] = useState("");
  const term = query.trim().toLowerCase();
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
        <img src="/county-view-1.webp" alt="" fetchPriority="high" />
        <div>
          <span>
            <MapPin size={16} /> Explore Kenya
          </span>
          <h1>Camping destinations in Kenya</h1>
          <p>
            Plan a lakeside weekend, a coastal escape or a few days in the
            highlands.
          </p>
        </div>
        <a href="/map">
          <MapIcon size={18} /> View campsite map
        </a>
      </section>
      <section className="destination-results">
        <div className="destination-tools">
          <h2 aria-live="polite">
            {results.length}{" "}
            {results.length === 1 ? "destination" : "destinations"}
          </h2>
          <label className="destination-search">
            <Search size={18} aria-hidden="true" />
            <input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              aria-label="Search destinations"
              placeholder="Search by destination or county…"
            />
          </label>
        </div>
        <div
          className="destination-kinds"
          role="group"
          aria-label="Destination type"
        >
          <button
            type="button"
            aria-pressed={!kind}
            onClick={() => setKind("")}
          >
            All places
          </button>
          {Object.entries(kinds)
            .filter(([key]) => rows.some((row) => row.kind === key))
            .map(([key, [label]]) => (
              <button
                type="button"
                key={key}
                aria-pressed={key === kind}
                onClick={() => setKind(key)}
              >
                {label}
              </button>
            ))}
        </div>
        {results.length ? (
          <div className="destination-grid">
            {results.map(({ slug, name, kind, intro, image_url, counties }) => {
              const [label, scene] = kinds[kind] || kinds.area;
              const photo = /^https:\/\//i.test(image_url || "");
              const count = counts[slug] || 0;
              return (
                <article className="destination-card" key={slug}>
                  <a href={"/destinations/" + slug}>
                    <div className="destination-art">
                      <img
                        src={
                          photo ? image_url : "/county-view-" + scene + ".webp"
                        }
                        width="640"
                        height="340"
                        loading="lazy"
                        alt=""
                      />
                      {!photo && <small>Illustration</small>}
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
                            ? count + (count === 1 ? " campsite" : " campsites")
                            : "Explore area"}
                        </span>
                        <span className="btn" aria-label={"Explore " + name}>
                          Explore <ArrowRight size={16} />
                        </span>
                      </div>
                    </div>
                  </a>
                </article>
              );
            })}
          </div>
        ) : (
          <div className="county-empty">
            <SearchX size={32} />
            <h3>No destinations match your search</h3>
            <button
              type="button"
              onClick={() => {
                setQuery("");
                setKind("");
              }}
            >
              Clear filters
            </button>
          </div>
        )}
      </section>
    </main>
  );
}
