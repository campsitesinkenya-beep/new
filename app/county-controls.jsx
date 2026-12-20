"use client";
import { useState, useRef, useEffect } from "react";
import Link from "next/link";
import {
  ArrowRight,
  ArrowUpDown,
  Search,
  SlidersHorizontal,
  X,
  CalendarDays,
  Tent,
} from "lucide-react";
import { today } from "../lib/data";

export function CountyList({ rows }) {
  const [q, setQ] = useState(""),
    [listed, setListed] = useState(false);
  const clean = (s) => s.toLowerCase().replace(/[^a-z0-9]/g, "");
  const shown = rows.filter(
    (c) => (!listed || c.total) && clean(c.name).includes(clean(q)),
  );
  return (
    <>
      <div className="county-search">
        <label>
          <Search size={19} />
          <input
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Find a county"
            aria-label="Find a county"
          />
        </label>
        <label>
          <input
            type="checkbox"
            checked={listed}
            onChange={(e) => setListed(e.target.checked)}
          />{" "}
          With campsites
        </label>
        <span role="status">
          {shown.length} of {rows.length} counties
        </span>
      </div>
      <div className="county-list">
        {shown.map((c) => (
          <Link prefetch={false} key={c.slug} href={"/counties/" + c.slug}>
            <img
              src={"/tent-pin-" + c.scene + ".webp"}
              width="52"
              height="52"
              alt=""
              loading="lazy"
            />
            <span>
              {c.name}
              <small>
                {c.total
                  ? c.total + " campsite" + (c.total === 1 ? "" : "s")
                  : "No listings yet"}
              </small>
            </span>
            <ArrowRight size={17} />
          </Link>
        ))}
      </div>
      {!shown.length && (
        <p>
          No counties match.{" "}
          <button
            onClick={() => {
              setQ("");
              setListed(false);
            }}
          >
            Clear search
          </button>
        </p>
      )}
    </>
  );
}
function FilterForm({ base, params, options, close, nationwide, fixed }) {
  const [start, setStart] = useState(params.checkin || "");
  const [end, setEnd] = useState(params.checkout || "");
  const [busy, setBusy] = useState(false);
  function submit(event) {
    event.preventDefault();
    if (busy) return;
    const values = new URLSearchParams();
    for (const [key, val] of new FormData(event.currentTarget))
      if (val.trim()) values.set(key, val.trim());
    const next = base + (values.size ? "?" + values : "");
    if (next === location.pathname + location.search) {
      close?.();
      document.getElementById("stays")?.scrollIntoView();
      return;
    }
    setBusy(true);
    location.assign(next + "#stays");
  }
  useEffect(() => {
    const reset = () => setBusy(false);
    window.addEventListener("pageshow", reset);
    return () => window.removeEventListener("pageshow", reset);
  }, []);
  return (
    <form action={base + "#stays"} onSubmit={submit} className="county-form">
      <div className="county-form-head">
        <SlidersHorizontal size={18} />
        <h2>Filters</h2>
        <a href={base + "#stays"}>Reset</a>
        {close && (
          <button
            className="county-close"
            type="button"
            onClick={close}
            aria-label="Close filters"
          >
            <X size={21} />
          </button>
        )}
      </div>
      <div className="county-fields">
        {["sort", "destination", "lat", "lng", "radius", fixed]
          .filter((key, index, keys) => key && keys.indexOf(key) === index)
          .map(
            (k) =>
              params[k] && (
                <input type="hidden" name={k} value={params[k]} key={k} />
              ),
          )}
        <label>
          {nationwide ? "Search campsites" : "Search this county"}
          <input
            name="q"
            type="search"
            placeholder="Camp or town"
            defaultValue={params.q}
          />
        </label>
        {nationwide ? (
          <div className="directory-selects">
            {["county", "type"]
              .filter((key) => key !== fixed)
              .map((key) => (
                <label key={key}>
                  {key === "county" ? "County" : "Camping style"}
                  <select
                    name={key}
                    aria-label={key === "county" ? "County" : "Camping style"}
                    defaultValue={params[key] || ""}
                  >
                    <option value="">
                      {key === "county" ? "All counties" : "All styles"}
                    </option>
                    {options[key].map(({ slug, name }) => (
                      <option key={slug} value={slug}>
                        {name}
                      </option>
                    ))}
                  </select>
                </label>
              ))}
          </div>
        ) : (
          <fieldset>
            <legend>
              <Tent size={17} />
              Camping style
            </legend>
            {options.type.slice(0, 4).map((t) => (
              <label className="county-choice" key={t.slug}>
                <input
                  type="radio"
                  value={t.slug}
                  name="type"
                  defaultChecked={params.type === t.slug}
                />
                {t.name}
                <small>{t.count}</small>
              </label>
            ))}
            {options.type.length > 4 && (
              <details
                open={options.type.slice(4).some((t) => t.slug === params.type)}
              >
                <summary>More styles</summary>
                {options.type.slice(4).map((t) => (
                  <label className="county-choice" key={t.slug}>
                    <input
                      type="radio"
                      value={t.slug}
                      name="type"
                      defaultChecked={params.type === t.slug}
                    />
                    {t.name}
                    <small>{t.count}</small>
                  </label>
                ))}
              </details>
            )}
            <label className="county-choice">
              <input
                type="radio"
                value=""
                name="type"
                defaultChecked={!params.type}
              />
              Any style
            </label>
          </fieldset>
        )}
        <fieldset>
          <legend>
            <CalendarDays size={17} />
            Trip details
          </legend>
          <label>
            Check in
            <input
              name="checkin"
              type="date"
              min={today()}
              value={start}
              onChange={(e) => {
                setStart(e.target.value);
                if (!e.target.value || end <= e.target.value) setEnd("");
              }}
            />
          </label>
          <label>
            Check out
            <input
              name="checkout"
              type="date"
              disabled={!start}
              min={
                start
                  ? new Date(Date.parse(start) + 86400000)
                      .toISOString()
                      .slice(0, 10)
                  : undefined
              }
              value={end}
              onChange={(e) => setEnd(e.target.value)}
            />
          </label>
          <label>
            Guests
            <input
              type="number"
              name="guests"
              defaultValue={params.guests}
              min="1"
              max="999"
              placeholder="Any group size"
            />
          </label>
        </fieldset>
        {["constituency", "activity", "amenity"].map(
          (key) =>
            key !== fixed &&
            options[key].length > 0 && (
              <label key={key}>
                {
                  {
                    constituency: "Constituency",
                    activity: "Activity",
                    amenity: "Facility",
                  }[key]
                }
                <select name={key} defaultValue={params[key] || ""}>
                  <option value="">All</option>
                  {options[key].map((t) => (
                    <option key={t.slug} value={t.slug}>
                      {t.name}
                    </option>
                  ))}
                </select>
              </label>
            ),
        )}
        <label>
          Maximum price (KSh)
          <input
            name="max"
            type="number"
            min={0}
            placeholder="Any price"
            defaultValue={params.max}
          />
        </label>
        <label>
          Minimum rating
          <select name="rating" defaultValue={params.rating || ""}>
            <option value="">Any rating</option>
            {[3, 4, 4.5].map((n) => (
              <option key={n} value={n}>
                {n}+ stars
              </option>
            ))}
          </select>
        </label>
        <fieldset>
          <legend>Preferences</legend>
          {Object.entries({
            family: "Family friendly",
            pets: "Pets allowed",
            accessible: "Accessible facilities",
          }).map(([k, v]) => (
            <label key={k} className="county-choice">
              <input
                type="checkbox"
                value="1"
                name={k}
                defaultChecked={params[k] === "1"}
              />
              {v}
            </label>
          ))}
        </fieldset>
      </div>
      <div className="county-apply">
        <button type="submit" disabled={busy}>
          {busy ? "Finding camps…" : "Apply filters"} <ArrowRight size={17} />
        </button>
      </div>
    </form>
  );
}
export function CountyFilters(props) {
  const dialog = useRef(null);
  const [shown, set] = useState(false);
  useEffect(() => {
    const media = matchMedia("(min-width: 901px)");
    const close = () => {
      if (media.matches) dialog.current?.close();
    };
    media.addEventListener("change", close);
    return () => media.removeEventListener("change", close);
  }, []);
  return (
    <>
      <aside className="county-sidebar">
        <FilterForm {...props} />
      </aside>
      <button
        className="county-open"
        aria-haspopup="dialog"
        onClick={() => {
          set(true);
          dialog.current.showModal();
        }}
      >
        <SlidersHorizontal size={17} />
        Filters{props.count > 0 ? " (" + props.count + ")" : ""}
      </button>
      <dialog
        ref={dialog}
        className="county-drawer"
        aria-label="Filter campsites"
        onClose={() => set(false)}
      >
        {shown && (
          <FilterForm {...props} close={() => dialog.current.close()} />
        )}
      </dialog>
    </>
  );
}
export function CountySort({ params, base }) {
  return (
    <label className="county-sort">
      <ArrowUpDown size={16} />
      <select
        aria-label="Sort campsites"
        defaultValue={params.sort || ""}
        onChange={(e) => {
          const q = new URLSearchParams(params);
          if (e.target.value) q.set("sort", e.target.value);
          else q.delete("sort");
          location.assign(base + (q.size ? "?" + q : "") + "#stays");
        }}
      >
        <option value="">Recommended</option>
        <option value="rating">Top rated</option>
        <option value="newest">Newest</option>
        <option value="price_asc">Lowest price</option>
        {params.lat && <option value="nearest">Nearest</option>}
      </select>
    </label>
  );
}
