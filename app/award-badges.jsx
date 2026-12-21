"use client";
import { useEffect, useState } from "react";
import { ArrowRight, Check, ChevronLeft, Search } from "lucide-react";
import { artwork, db, read } from "../lib/data";
import { badges, group, MAX_BADGES } from "../lib/badges";
import { CardBadges, Patch } from "./badge";

async function every(table, fields, filter = (q) => q, key = "id") {
  const rows = [];
  for (let from = 0; ; from += 500) {
    const batch = await read(
      filter(db.from(table).select(fields))
        .order(key)
        .range(from, from + 499),
    );
    rows.push(...batch);
    if (batch.length < 500) return rows;
  }
}
const load = async () => {
  const [camps, awards] = await Promise.all([
    every(
      "campsite_cards",
      "id,slug,name,town,county,categories,image,google_rating",
      (q) => q.eq("status", "published"),
    ),
    every(
      "campsite_badges",
      "campsite_id,badge,note,awarded_at",
      undefined,
      "campsite_id",
    ),
  ]);
  return { camps: camps.sort((a, b) => a.name.localeCompare(b.name)), awards };
};
export default function AwardBadges() {
  const [data, set] = useState(null),
    [error, fail] = useState(""),
    [q, search] = useState(""),
    [only, narrow] = useState(false),
    [open, choose] = useState(""),
    [busy, wait] = useState(""),
    [message, say] = useState("");
  useEffect(() => {
    load()
      .then(set)
      .catch((e) =>
        fail(
          ["42P01", "PGRST205"].includes(e.code)
            ? "Badges need a database update before they can be used."
            : e.message,
        ),
      );
  }, []);
  if (error)
    return (
      <p className="field-error" role="alert">
        {error}
      </p>
    );
  if (!data) return <p role="status">Loading camps…</p>;
  const given = group(data.awards);
  const camp = data.camps.find((c) => c.id === open);
  const list = given.get(open) || [];
  const words = q.trim().toLowerCase();
  const found = data.camps.filter(
    (c) =>
      (!only || given.has(c.id)) &&
      [c.name, c.town, c.county].join(" ").toLowerCase().includes(words),
  );
  async function save(badge, request, change, done) {
    if (busy) return;
    wait(badge.slug);
    say("");
    try {
      await read(request);
      set((old) => ({ ...old, awards: change(old.awards) }));
      say(done);
    } catch (e) {
      say(e.message);
    } finally {
      wait("");
    }
  }
  const same = (badge) => (a) =>
    a.campsite_id === open && a.badge === badge.slug;
  const toggle = (badge) =>
    list.some((b) => b.slug === badge.slug)
      ? save(
          badge,
          db
            .from("campsite_badges")
            .delete()
            .match({ campsite_id: open, badge: badge.slug }),
          (old) => old.filter((a) => !same(badge)(a)),
          badge.name + " removed.",
        )
      : save(
          badge,
          db
            .from("campsite_badges")
            .insert({ campsite_id: open, badge: badge.slug }),
          (old) => [
            ...old,
            {
              campsite_id: open,
              badge: badge.slug,
              note: null,
              awarded_at: new Date().toISOString(),
            },
          ],
          badge.name + " awarded. It’s on the site now.",
        );
  function reason(badge, value) {
    const note = value.trim() || null;
    if (note === (badge.note || null)) return;
    save(
      badge,
      db
        .from("campsite_badges")
        .update({ note })
        .match({ campsite_id: open, badge: badge.slug }),
      (old) => old.map((a) => (same(badge)(a) ? { ...a, note } : a)),
      "Reason saved.",
    );
  }
  if (camp)
    return (
      <div className="management award">
        <button
          type="button"
          className="btn is-quiet"
          onClick={() => {
            choose("");
            say("");
          }}
        >
          <ChevronLeft size={18} aria-hidden="true" /> All camps
        </button>
        <div className="award-camp">
          <div className="award-preview">
            <img
              src={camp.image?.url || "/county-view-" + artwork(camp) + ".webp"}
              alt=""
              width="640"
              height="424"
            />
            <CardBadges list={list} />
          </div>
          <div>
            <h3>{camp.name}</h3>
            <p>{[camp.town, camp.county].filter(Boolean).join(", ")}</p>
            <p>
              {list.length} of {MAX_BADGES} badges. The first two show on the
              card, and all of them show on the camp’s page.
            </p>
            <a href={"/campsites/" + camp.slug}>
              See the page <ArrowRight size={16} aria-hidden="true" />
            </a>
          </div>
        </div>
        <p role="status" className="award-message">
          {message || "Tap a patch to award it. Tap again to take it back."}
        </p>
        <div className="award-patches">
          {badges.map((b) => {
            const on = list.some((x) => x.slug === b.slug);
            return (
              <button
                type="button"
                key={b.slug}
                aria-pressed={on}
                disabled={Boolean(busy) || (!on && list.length >= MAX_BADGES)}
                onClick={() => toggle(b)}
              >
                <Patch badge={b} />
                <b>{b.name}</b>
                <small>{b.about}</small>
                {on && (
                  <i>
                    <Check size={15} aria-hidden="true" />
                  </i>
                )}
              </button>
            );
          })}
        </div>
        {list.length > 0 && (
          <div className="award-reasons">
            <h3>Say why, if you like</h3>
            {list.map((b) => (
              <label key={open + b.slug}>
                {b.name}
                <input
                  defaultValue={b.note || ""}
                  maxLength={160}
                  placeholder={b.about}
                  onBlur={(e) => reason(b, e.target.value)}
                />
              </label>
            ))}
          </div>
        )}
      </div>
    );
  return (
    <div className="management award">
      <div className="award-tools">
        <label className="award-search">
          <Search size={18} aria-hidden="true" />
          <input
            type="search"
            value={q}
            placeholder="Find a camp, town or county"
            aria-label="Find a camp"
            onChange={(e) => search(e.target.value)}
          />
        </label>
        <label className="award-only">
          <input
            type="checkbox"
            checked={only}
            onChange={(e) => narrow(e.target.checked)}
          />
          Only camps with badges ({given.size})
        </label>
      </div>
      <ul className="award-list">
        {found.slice(0, 30).map((c) => (
          <li key={c.id}>
            <button type="button" onClick={() => choose(c.id)}>
              <span>
                <b>{c.name}</b>
                <small>{[c.town, c.county].filter(Boolean).join(", ")}</small>
              </span>
              <span className="award-mini">
                {(given.get(c.id) || []).map((b) => (
                  <Patch key={b.slug} badge={b} size={34} />
                ))}
              </span>
              <ArrowRight size={18} aria-hidden="true" />
            </button>
          </li>
        ))}
      </ul>
      <small>
        {found.length > 30
          ? "Showing 30 of " + found.length + ". Search to narrow the list."
          : found.length
            ? ""
            : "No camp matches."}
      </small>
    </div>
  );
}
