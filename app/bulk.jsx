"use client";
import { useState } from "react";
import { X } from "lucide-react";
import { db, read } from "../lib/data";
import { inBulk } from "../lib/bulk";

// Which records are ticked. Records that leave the list are let go.
export function usePicked(ids) {
  const [raw, set] = useState([]);
  const picked = raw.filter((id) => ids.includes(id));
  return {
    picked,
    has: (id) => picked.includes(id),
    flip: (id) =>
      set(
        picked.includes(id) ? picked.filter((x) => x !== id) : [...picked, id],
      ),
    all: () => set(ids),
    some: (list) => set([...new Set([...picked, ...list])]),
    none: () => set([]),
  };
}
export function Tick({ pick, id, name }) {
  return (
    <label className="bulk-tick">
      <input
        type="checkbox"
        checked={pick.has(id)}
        onChange={() => pick.flip(id)}
      />
      <span className="sr-only">Select {name}</span>
    </label>
  );
}
// The bar above every admin list. Each action is [label, run, danger].
export function BulkBar({ pick, shown, total, actions, busy }) {
  const n = pick.picked.length;
  const every = shown.length > 0 && shown.every(pick.has);
  if (!total || !actions.length) return null;
  return (
    <div className="bulk-bar" data-on={n ? "" : undefined}>
      <label className="bulk-tick">
        <input
          type="checkbox"
          checked={every}
          ref={(el) => {
            if (el) el.indeterminate = n > 0 && !every;
          }}
          onChange={() => (every ? pick.none() : pick.some(shown))}
        />
        <span>{n ? n + " selected" : "Select"}</span>
      </label>
      {n > 0 && n < total && (
        <button type="button" className="text-button" onClick={pick.all}>
          Select all {total}
        </button>
      )}
      {n > 0 && (
        <>
          <span className="bulk-acts">
            {actions.map(([label, run, danger]) => (
              <button
                type="button"
                key={label}
                disabled={busy}
                data-danger={danger ? "" : undefined}
                onClick={() => run(pick.picked)}
              >
                {label}
              </button>
            ))}
          </span>
          <button
            type="button"
            className="text-button"
            aria-label="Clear selection"
            onClick={pick.none}
          >
            <X size={18} aria-hidden="true" />
          </button>
        </>
      )}
    </div>
  );
}
const idsOf = (rows) => rows.map((r) => r.id);
export const changeMany = (table, ids, value, only = (q) => q) =>
  inBulk(ids, async (part) =>
    idsOf(
      await read(
        only(db.from(table).update(value).in("id", part)).select("id"),
      ),
    ),
  );
export const deleteMany = (table, ids) =>
  inBulk(ids, async (part) =>
    idsOf(await read(db.from(table).delete().in("id", part).select("id"))),
  );
// Camps take their photos, prices, bookings and reviews with them, so the
// word has to be typed.
export function sureToDelete(n, what, warning) {
  if (!warning)
    return confirm(
      "Delete " + n + " " + what + (n === 1 ? "" : "s") + " for good?",
    );
  return (
    prompt(
      "Delete " +
        n +
        " " +
        what +
        (n === 1 ? "" : "s") +
        " for good? " +
        warning +
        " This cannot be undone. Type DELETE to go on.",
    ) === "DELETE"
  );
}
export const CAMP_WARNING =
  "Their photos, prices, reviews and booking requests are deleted too.";
