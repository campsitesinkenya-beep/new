"use client";
import { useEffect, useRef, useState } from "react";
import {
  ArrowRight,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronUp,
  Pencil,
  Plus,
  Search,
  Trash2,
  Undo2,
  X,
} from "lucide-react";
import { artwork, db, read } from "../lib/data";
import {
  badgeProblem,
  colours,
  contrast,
  group,
  MAX_BADGES,
  shapes,
  slugify,
  split,
} from "../lib/badges";
import { art, CardBadges, Patch } from "./badge";

const PAGE = 25;
const plural = (n, word = "camp") => n + " " + word + (n === 1 ? "" : "s");
async function every(table, fields, order, filter = (q) => q) {
  const rows = [];
  for (let from = 0; ; from += 500) {
    let query = filter(db.from(table).select(fields));
    for (const key of order) query = query.order(key);
    const batch = await read(query.range(from, from + 499));
    rows.push(...batch);
    if (batch.length < 500) return rows;
  }
}
const load = async () => {
  const [camps, awards, badges] = await Promise.all([
    every(
      "campsite_cards",
      "id,slug,name,town,county,categories,image",
      ["id"],
      (q) => q.eq("status", "published"),
    ),
    every("campsite_badges", "campsite_id,badge,note,awarded_at", [
      "campsite_id",
      "badge",
    ]),
    every("badges", "*", ["sort", "slug"]),
  ]);
  return {
    camps: camps.sort((a, b) => a.name.localeCompare(b.name)),
    awards,
    badges,
  };
};
// Long lists of camps go in several requests so the address stays short.
async function inParts(ids, run) {
  for (let i = 0; i < ids.length; i += 50) await run(ids.slice(i, i + 50));
}
const give = (rows) =>
  read(db.from("campsite_badges").insert(rows).select("campsite_id"));
const take = (ids, badge) =>
  inParts(ids, (part) =>
    read(
      db
        .from("campsite_badges")
        .delete()
        .eq("badge", badge)
        .in("campsite_id", part),
    ),
  );

export default function AwardBadges() {
  const [data, set] = useState(null),
    [error, fail] = useState(""),
    [view, show] = useState("camps"),
    [open, choose] = useState(""),
    [busy, wait] = useState(false),
    [note, tell] = useState(null);
  useEffect(() => {
    load()
      .then(set)
      .catch((e) =>
        fail(
          ["42P01", "PGRST205", "PGRST204", "42703"].includes(e.code)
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

  // Runs one change at a time, then shows what happened.
  async function act(work) {
    if (busy) return false;
    wait(true);
    tell(null);
    try {
      tell(await work());
      return true;
    } catch (e) {
      tell({ text: e.message, bad: true });
      // Part of a long change may have gone through, so read it all again.
      load()
        .then(set)
        .catch(() => {});
      return false;
    } finally {
      wait(false);
    }
  }
  const change = (key, fn) => set((old) => ({ ...old, [key]: fn(old[key]) }));
  const added = (rows) =>
    change("awards", (old) => [
      ...old,
      ...rows.map((r) => ({
        note: null,
        awarded_at: new Date().toISOString(),
        ...r,
      })),
    ]);
  const removed = (ids, badge) => {
    const gone = new Set(ids);
    change("awards", (old) =>
      old.filter((a) => a.badge !== badge || !gone.has(a.campsite_id)),
    );
  };

  function award(ids, badge) {
    const { ready, has, full } = split(ids, badge.slug, data.awards);
    return act(async () => {
      const left = [
        has.length && plural(has.length) + " already had it",
        full.length &&
          plural(full.length) + " already at " + MAX_BADGES + " badges",
      ]
        .filter(Boolean)
        .join(", ");
      if (!ready.length) return { text: "Nothing to add: " + left + "." };
      const rows = ready.map((campsite_id) => ({
        campsite_id,
        badge: badge.slug,
      }));
      await give(rows);
      added(rows);
      return {
        text:
          badge.name +
          " awarded to " +
          plural(ready.length) +
          "." +
          (left ? " Skipped: " + left + "." : ""),
        undo: () =>
          act(async () => {
            await take(ready, badge.slug);
            removed(ready, badge.slug);
            return { text: "Undone." };
          }),
      };
    });
  }
  function revoke(ids, badge) {
    const wanted = new Set(ids);
    const old = data.awards.filter(
      (a) => a.badge === badge.slug && wanted.has(a.campsite_id),
    );
    return act(async () => {
      if (!old.length) return { text: "None of those camps have it." };
      const from = old.map((a) => a.campsite_id);
      await take(from, badge.slug);
      removed(from, badge.slug);
      return {
        text: badge.name + " taken back from " + plural(from.length) + ".",
        undo: () =>
          act(async () => {
            const rows = old.map(({ campsite_id, badge: b, note: n }) => ({
              campsite_id,
              badge: b,
              note: n,
            }));
            await give(rows);
            added(rows);
            return { text: "Undone." };
          }),
      };
    });
  }
  const shared = { data, change, busy, act, award, revoke };
  const camp = data.camps.find((c) => c.id === open);
  return (
    <div className="management award" aria-busy={busy}>
      {!camp && (
        <div className="award-tabs">
          {[
            ["camps", "Award to camps"],
            ["badges", "Manage badges"],
          ].map(([key, label]) => (
            <button
              type="button"
              key={key}
              aria-pressed={view === key}
              onClick={() => {
                show(key);
                tell(null);
              }}
            >
              {label}
              {key === "badges" && <small>{data.badges.length}</small>}
            </button>
          ))}
        </div>
      )}
      <div
        className="award-message"
        role={note?.bad ? "alert" : "status"}
        data-bad={note?.bad || undefined}
        hidden={!note && !busy}
      >
        {busy ? "Saving…" : note?.text}
        {note?.undo && !busy && (
          <button type="button" onClick={note.undo}>
            <Undo2 size={16} aria-hidden="true" /> Undo
          </button>
        )}
      </div>
      {camp ? (
        <OneCamp
          {...shared}
          camp={camp}
          back={() => {
            choose("");
            tell(null);
          }}
        />
      ) : view === "badges" ? (
        <Manage {...shared} />
      ) : null}
      {/* Stays mounted so the search and ticks survive a visit to one camp. */}
      <div hidden={Boolean(camp) || view !== "camps"}>
        <Camps
          {...shared}
          pick={(id) => {
            choose(id);
            tell(null);
          }}
          manage={() => show("badges")}
        />
      </div>
    </div>
  );
}

function Camps({ data, busy, award, revoke, pick, manage }) {
  const [q, search] = useState(""),
    [county, within] = useState(""),
    [having, narrow] = useState(""),
    [ticked, tick] = useState(() => new Set()),
    [shown, more] = useState(PAGE),
    [slug, select] = useState("");
  const every = useRef(null);
  const given = group(data.awards, data.badges);
  const words = q.trim().toLowerCase();
  const found = data.camps.filter((c) => {
    const list = given.get(c.id) || [];
    return (
      (!county || c.county === county) &&
      (!having ||
        (having === "none"
          ? !list.length
          : having === "any"
            ? list.length
            : list.some((b) => b.slug === having))) &&
      [c.name, c.town, c.county].join(" ").toLowerCase().includes(words)
    );
  });
  const counties = [
    ...new Set(data.camps.map((c) => c.county).filter(Boolean)),
  ].sort();
  const inView = found.filter((c) => ticked.has(c.id)).length;
  const all = found.length > 0 && inView === found.length;
  useEffect(() => {
    if (every.current) every.current.indeterminate = inView > 0 && !all;
  }, [inView, all]);
  const reset = (fn) => (e) => {
    fn(e.target.value);
    more(PAGE);
  };
  function finish() {
    tick(new Set());
    select("");
  }
  const usable = data.badges.filter((b) => b.active);
  const badge = usable.find((b) => b.slug === slug);
  const ids = [...ticked];
  const holders = badge
    ? data.awards.filter((a) => a.badge === slug && ticked.has(a.campsite_id))
        .length
    : 0;
  return (
    <>
      <div className="award-tools">
        <label className="award-search">
          <Search size={18} aria-hidden="true" />
          <input
            type="search"
            value={q}
            placeholder="Find a camp, town or county"
            aria-label="Find a camp"
            onChange={reset(search)}
          />
        </label>
        <select aria-label="County" value={county} onChange={reset(within)}>
          <option value="">All counties</option>
          {counties.map((x) => (
            <option key={x}>{x}</option>
          ))}
        </select>
        <select
          aria-label="Badges held"
          value={having}
          onChange={reset(narrow)}
        >
          <option value="">With or without badges</option>
          <option value="none">No badges yet</option>
          <option value="any">Any badge</option>
          {data.badges.map((b) => (
            <option key={b.slug} value={b.slug}>
              Has {b.name}
            </option>
          ))}
        </select>
      </div>
      <div className="award-all">
        <label>
          <input
            ref={every}
            type="checkbox"
            checked={all}
            disabled={!found.length}
            onChange={() => {
              const next = new Set(ticked);
              for (const c of found)
                if (all) next.delete(c.id);
                else next.add(c.id);
              tick(next);
            }}
          />
          {all ? "Untick" : "Tick"} all {plural(found.length)} found
        </label>
        <span>Tick camps to award in bulk, or open one.</span>
      </div>
      <ul className="award-list">
        {found.slice(0, shown).map((c) => (
          <li key={c.id} data-on={ticked.has(c.id) || undefined}>
            <input
              type="checkbox"
              aria-label={"Tick " + c.name}
              checked={ticked.has(c.id)}
              onChange={() => {
                const next = new Set(ticked);
                if (!next.delete(c.id)) next.add(c.id);
                tick(next);
              }}
            />
            <button type="button" onClick={() => pick(c.id)}>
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
      {!found.length && <p>No camp matches. Try another word or county.</p>}
      {found.length > shown && (
        <button
          type="button"
          className="btn is-quiet"
          onClick={() => more(shown + 50)}
        >
          Show more <ChevronDown size={17} aria-hidden="true" />
        </button>
      )}
      {ticked.size > 0 && (
        <div className="award-bar" role="region" aria-label="Bulk award">
          <div className="award-bar-head">
            <strong>{plural(ticked.size)} ticked</strong>
            <button type="button" onClick={() => tick(new Set())}>
              <X size={16} aria-hidden="true" /> Clear
            </button>
          </div>
          {usable.length ? (
            <div className="award-choose">
              {usable.map((b) => (
                <button
                  type="button"
                  key={b.slug}
                  aria-pressed={slug === b.slug}
                  title={b.about}
                  onClick={() => select(slug === b.slug ? "" : b.slug)}
                >
                  <Patch badge={b} size={44} />
                  <span>{b.name}</span>
                </button>
              ))}
            </div>
          ) : (
            <p>
              There are no badges to give.{" "}
              <button type="button" className="text-button" onClick={manage}>
                Create one
              </button>
            </p>
          )}
          <div className="award-go">
            <button
              type="button"
              className="btn orange"
              disabled={!badge || busy}
              onClick={async () => {
                if (await award(ids, badge)) finish();
              }}
            >
              {badge ? "Award to " + plural(ids.length) : "Choose a badge"}
            </button>
            <button
              type="button"
              className="btn is-quiet"
              disabled={!holders || busy}
              onClick={async () => {
                if (await revoke(ids, badge)) finish();
              }}
            >
              Take back{holders ? " from " + holders : ""}
            </button>
          </div>
        </div>
      )}
    </>
  );
}

function OneCamp({ data, change, busy, act, award, revoke, camp, back }) {
  const list = group(data.awards, data.badges).get(camp.id) || [];
  const total = data.awards.filter((a) => a.campsite_id === camp.id).length;
  function reason(badge, value) {
    const note = value.trim() || null;
    if (note === (badge.note || null)) return;
    act(async () => {
      await read(
        db
          .from("campsite_badges")
          .update({ note })
          .match({ campsite_id: camp.id, badge: badge.slug }),
      );
      change("awards", (old) =>
        old.map((a) =>
          a.campsite_id === camp.id && a.badge === badge.slug
            ? { ...a, note }
            : a,
        ),
      );
      return { text: "Reason saved." };
    });
  }
  return (
    <>
      <button type="button" className="btn is-quiet" onClick={back}>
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
            {total} of {MAX_BADGES} badges. Tap a patch to award it, and tap
            again to take it back.
          </p>
          <a href={"/campsites/" + camp.slug}>
            See the page <ArrowRight size={16} aria-hidden="true" />
          </a>
        </div>
      </div>
      <div className="award-patches">
        {data.badges
          .filter((b) => b.active)
          .map((b) => {
            const on = list.some((x) => x.slug === b.slug);
            return (
              <button
                type="button"
                key={b.slug}
                aria-pressed={on}
                disabled={busy || (!on && total >= MAX_BADGES)}
                onClick={() => (on ? revoke : award)([camp.id], b)}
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
            <label key={b.slug}>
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
    </>
  );
}

function Manage({ data, change, busy, act }) {
  const [editing, edit] = useState(null),
    [asking, ask] = useState("");
  const uses = (slug) => data.awards.filter((a) => a.badge === slug).length;
  const place = (list) =>
    [...list].sort((a, b) => a.sort - b.sort || a.slug.localeCompare(b.slug));
  if (editing)
    return (
      <BadgeForm
        badge={editing}
        taken={data.badges.map((b) => b.slug)}
        busy={busy}
        cancel={() => edit(null)}
        save={async (v) => {
          const { slug, ...row } = v;
          const done = await act(async () => {
            const saved = await read(
              (editing.slug
                ? db.from("badges").update(row).eq("slug", slug)
                : db.from("badges").insert({
                    ...row,
                    slug,
                    sort: Math.max(0, ...data.badges.map((b) => b.sort)) + 10,
                  })
              )
                .select()
                .single(),
            );
            change("badges", (old) =>
              place([...old.filter((b) => b.slug !== slug), saved]),
            );
            return {
              text: saved.name + (editing.slug ? " saved." : " created."),
            };
          });
          if (done) edit(null);
        }}
      />
    );
  // Swaps two neighbours by renumbering them.
  function move(i, by) {
    const list = [...data.badges];
    [list[i], list[i + by]] = [list[i + by], list[i]];
    const next = list.map((b, n) => ({ ...b, sort: (n + 1) * 10 }));
    const moved = next.filter(
      (b) => data.badges.find((x) => x.slug === b.slug).sort !== b.sort,
    );
    act(async () => {
      for (const { slug, sort } of moved)
        await read(db.from("badges").update({ sort }).eq("slug", slug));
      change("badges", () => next);
      return { text: "Order saved." };
    });
  }
  return (
    <>
      <div className="badge-top">
        <p>
          Badges show on camps in this order. Hidden ones keep their camps but
          don’t show on the site.
        </p>
        <button
          type="button"
          className="btn orange"
          onClick={() =>
            edit({
              slug: "",
              name: "",
              about: "",
              shape: "circle",
              art: "star",
              back: colours[0][1],
              front: colours[0][2],
              active: true,
            })
          }
        >
          <Plus size={18} aria-hidden="true" /> New badge
        </button>
      </div>
      <ul className="badge-rows">
        {data.badges.map((b, i) => (
          <li key={b.slug} data-hidden={!b.active || undefined}>
            <Patch badge={b} size={62} />
            <div>
              <b>
                {b.name} {!b.active && <i>Hidden</i>}
              </b>
              <p>{b.about}</p>
              <small>{plural(uses(b.slug))}</small>
            </div>
            {asking === b.slug ? (
              <div className="badge-sure" role="alert">
                <span>
                  Delete {b.name}
                  {uses(b.slug)
                    ? " and take it off " + plural(uses(b.slug)) + "?"
                    : "?"}{" "}
                  This can’t be undone.
                </span>
                <button
                  type="button"
                  className="btn"
                  data-danger=""
                  disabled={busy}
                  onClick={() =>
                    act(async () => {
                      await read(db.from("badges").delete().eq("slug", b.slug));
                      change("badges", (old) =>
                        old.filter((x) => x.slug !== b.slug),
                      );
                      change("awards", (old) =>
                        old.filter((a) => a.badge !== b.slug),
                      );
                      ask("");
                      return { text: b.name + " deleted." };
                    })
                  }
                >
                  Delete
                </button>
                <button
                  type="button"
                  className="btn is-quiet"
                  onClick={() => ask("")}
                >
                  Keep it
                </button>
              </div>
            ) : (
              <div className="badge-actions">
                <button
                  type="button"
                  aria-label={"Move " + b.name + " up"}
                  disabled={!i || busy}
                  onClick={() => move(i, -1)}
                >
                  <ChevronUp size={18} aria-hidden="true" />
                </button>
                <button
                  type="button"
                  aria-label={"Move " + b.name + " down"}
                  disabled={i === data.badges.length - 1 || busy}
                  onClick={() => move(i, 1)}
                >
                  <ChevronDown size={18} aria-hidden="true" />
                </button>
                <button
                  type="button"
                  aria-label={"Edit " + b.name}
                  onClick={() => edit(b)}
                >
                  <Pencil size={17} aria-hidden="true" />
                </button>
                <button
                  type="button"
                  aria-label={"Delete " + b.name}
                  onClick={() => ask(b.slug)}
                >
                  <Trash2 size={17} aria-hidden="true" />
                </button>
              </div>
            )}
          </li>
        ))}
      </ul>
      {!data.badges.length && <p>No badges yet. Create the first one.</p>}
    </>
  );
}

function BadgeForm({ badge, taken, busy, save, cancel }) {
  const [v, update] = useState(() => ({ ...badge })),
    [problem, warn] = useState("");
  const put = (key, value) => {
    update((old) => ({ ...old, [key]: value }));
    warn("");
  };
  function submit(e) {
    e.preventDefault();
    let found = badgeProblem(v);
    let { slug } = badge;
    if (!slug) {
      slug = slugify(v.name);
      if (!found && slug.length < 2) found = "Use some letters in the name.";
      else if (!found && taken.includes(slug))
        found = "There is already a badge with that name.";
    }
    if (found) return warn(found);
    const { name, about, shape, art: picture, back, front, active } = v;
    save({
      slug,
      name: name.trim(),
      about: about.trim(),
      shape,
      art: picture,
      back: back.toLowerCase(),
      front: front.toLowerCase(),
      active,
    });
  }
  return (
    <form className="badge-form" data-steps="" onSubmit={submit}>
      <div className="badge-show">
        <Patch badge={v} />
        <b>{v.name || "New badge"}</b>
        <small>{v.about || "What it tells campers"}</small>
      </div>
      <div className="badge-fields">
        <h3>{badge.slug ? "Edit " + badge.name : "New badge"}</h3>
        <label>
          Name
          <input
            value={v.name}
            maxLength={40}
            required
            onChange={(e) => put("name", e.target.value)}
          />
        </label>
        <label>
          What it means
          <input
            value={v.about}
            maxLength={120}
            required
            placeholder="One short line campers will read"
            onChange={(e) => put("about", e.target.value)}
          />
        </label>
        <fieldset>
          <legend>Picture</legend>
          <div className="badge-options">
            {Object.keys(art).map((key) => (
              <button
                type="button"
                key={key}
                aria-label={key.replaceAll("-", " ")}
                aria-pressed={v.art === key}
                onClick={() => put("art", key)}
              >
                <Patch badge={{ ...v, art: key }} size={50} />
              </button>
            ))}
          </div>
        </fieldset>
        <fieldset>
          <legend>Shape</legend>
          <div className="badge-options">
            {shapes.map((key) => (
              <button
                type="button"
                key={key}
                aria-label={key}
                aria-pressed={v.shape === key}
                onClick={() => put("shape", key)}
              >
                <Patch badge={{ ...v, shape: key }} size={50} />
              </button>
            ))}
          </div>
        </fieldset>
        <fieldset>
          <legend>Colours</legend>
          <div className="badge-options">
            {colours.map(([name, back, front]) => (
              <button
                type="button"
                key={name}
                className="badge-colour"
                aria-label={name}
                aria-pressed={v.back === back && v.front === front}
                style={{ "--patch": back, "--thread": front }}
                onClick={() => {
                  put("back", back);
                  put("front", front);
                }}
              />
            ))}
          </div>
          <div className="badge-own">
            {[
              ["back", "Cloth"],
              ["front", "Thread"],
            ].map(([key, label]) => (
              <label key={key}>
                <input
                  type="color"
                  value={v[key]}
                  onChange={(e) => put(key, e.target.value)}
                />
                {label}
              </label>
            ))}
            {contrast(v.back, v.front) < 3 && (
              <small>These are hard to tell apart.</small>
            )}
          </div>
        </fieldset>
        <label className="badge-active">
          <input
            type="checkbox"
            checked={v.active}
            onChange={(e) => put("active", e.target.checked)}
          />
          Show this badge on the site
        </label>
        {problem && (
          <p className="field-error" role="alert">
            {problem}
          </p>
        )}
        <div className="award-go">
          <button type="submit" className="btn orange" disabled={busy}>
            {busy ? "Saving…" : badge.slug ? "Save changes" : "Create badge"}
          </button>
          <button type="button" className="btn is-quiet" onClick={cancel}>
            Cancel
          </button>
        </div>
      </div>
    </form>
  );
}
