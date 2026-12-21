"use client";
import { useState, useRef, useEffect } from "react";
import Link from "next/link";
import {
  ArrowRight,
  ArrowUpDown,
  Search,
  SlidersHorizontal,
  X,
} from "lucide-react";
import { today } from "../lib/data";
import { CampIcon } from "./icons";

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
function Choices({ name, items, chosen, first = 5, type = "checkbox" }) {
  const picked = (chosen || "").split(",");
  const row = (x) => (
    <label className="county-choice" key={x.slug}>
      <input
        type={type}
        name={name}
        value={x.slug}
        defaultChecked={picked.includes(x.slug)}
      />
      <CampIcon slug={x.slug} size={17} />
      {x.name.replace(/ Camping$/, "")}
      <small>{x.count}</small>
    </label>
  );
  const rest = items.slice(first);
  return (
    <>
      {items.slice(0, first).map(row)}
      {rest.length > 0 && (
        <details open={rest.some((x) => picked.includes(x.slug))}>
          <summary>Show {rest.length} more</summary>
          {rest.map(row)}
        </details>
      )}
    </>
  );
}
// Order follows how people narrow a trip: place, dates, kind of stay,
// must-haves, quality, then the finer details.
function FilterForm({ base, params, options, close, fixed, priced, total }) {
  const [start, setStart] = useState(params.checkin || "");
  const [end, setEnd] = useState(params.checkout || "");
  const [busy, setBusy] = useState(false);
  function submit(event) {
    event.preventDefault();
    if (busy) return;
    const picked = {};
    for (const [key, val] of new FormData(event.currentTarget))
      if (val.trim()) (picked[key] ??= []).push(val.trim());
    const values = new URLSearchParams(
      Object.entries(picked).map(([key, list]) => [key, list.join(",")]),
    );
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
        {["sort", "destination", "lat", "lng", "radius"]
          .filter((key) => key !== fixed)
          .map(
            (k) =>
              params[k] && (
                <input type="hidden" name={k} value={params[k]} key={k} />
              ),
          )}
        <label>
          Where
          <input
            name="q"
            type="search"
            placeholder="Camp, town or park"
            defaultValue={params.q}
          />
        </label>
        {["county", "constituency"].map(
          (key) =>
            key !== fixed &&
            options[key].length > 0 && (
              <label key={key}>
                {key === "county" ? "County" : "Constituency"}
                <select name={key} defaultValue={params[key] || ""}>
                  <option value="">
                    {key === "county" ? "All of Kenya" : "All constituencies"}
                  </option>
                  {options[key].map(({ slug, name, count }) => (
                    <option key={slug} value={slug}>
                      {name + (count ? " (" + count + ")" : "")}
                    </option>
                  ))}
                </select>
              </label>
            ),
        )}
        <fieldset>
          <legend>When and who</legend>
          <div className="filter-dates">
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
          </div>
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
        {fixed !== "type" && options.type.length > 0 && (
          <fieldset>
            <legend>Camping style</legend>
            <Choices name="type" items={options.type} chosen={params.type} />
          </fieldset>
        )}
        {options.amenity.length > 0 && (
          <fieldset>
            <legend>Must-haves</legend>
            <Choices
              name="amenity"
              items={options.amenity}
              chosen={params.amenity}
            />
          </fieldset>
        )}
        {priced && (
          <label>
            Most you’d pay (KSh)
            <input
              name="max"
              type="number"
              min={0}
              placeholder="Any price"
              defaultValue={params.max}
            />
          </label>
        )}
        <fieldset>
          <legend>Guest rating</legend>
          <div className="filter-ratings">
            {[
              ["", "Any"],
              ["4", "4+"],
              ["4.5", "4.5+"],
            ].map(([value, label]) => (
              <label key={label}>
                <input
                  type="radio"
                  name="rating"
                  value={value}
                  defaultChecked={(params.rating || "") === value}
                />
                <span>{label}</span>
              </label>
            ))}
          </div>
        </fieldset>
        {options.activity.length > 0 && (
          <fieldset>
            <legend>Things to do</legend>
            <Choices
              name="activity"
              items={options.activity}
              chosen={params.activity}
              first={4}
            />
          </fieldset>
        )}
        <fieldset>
          <legend>Good for</legend>
          {Object.entries({
            family: "Families",
            pets: "Pets",
            accessible: "Step-free access",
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
          {busy
            ? "Finding camps…"
            : close && total
              ? "Update " + total + " results"
              : "Show campsites"}{" "}
          <ArrowRight size={17} />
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
export function CountySort({ params, base, priced }) {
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
        {priced && <option value="price_asc">Lowest price</option>}
        {params.lat && <option value="nearest">Nearest</option>}
      </select>
    </label>
  );
}
