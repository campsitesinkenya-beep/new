"use client";
import { useEffect, useState } from "react";
import { db, read, today } from "../lib/data";
import { kes } from "../lib/growth";
export default function Revenue({ days }) {
  const [report, set] = useState(null),
    [rows, list] = useState([]),
    [message, say] = useState(""),
    [version, refresh] = useState(0),
    [busy, wait] = useState(false);
  useEffect(() => {
    let active = true;
    Promise.all([
      read(db.rpc("ck_growth", { days })),
      read(
        db
          .from("ck_revenue")
          .select("*")
          .order("created_at", { ascending: false })
          .limit(100),
      ),
    ])
      .then(([r, entries]) => {
        if (active) {
          set({ ...r, days });
          list(entries);
        }
      })
      .catch((e) => {
        if (active) say(e.message);
      });
    return () => {
      active = false;
    };
  }, [days, version]);
  async function save(e) {
    e.preventDefault();
    const form = e.currentTarget,
      values = Object.fromEntries(new FormData(form));
    wait(true);
    try {
      const payload = Object.fromEntries(
        Object.entries(values).map(([k, v]) => [k, v.trim() || null]),
      );
      if (payload.booking_ref)
        payload.booking_ref = payload.booking_ref.toUpperCase();
      const table = db.from("ck_revenue");
      await read(
        (form.dataset.id
          ? table.update(payload).eq("id", form.dataset.id)
          : table.insert(payload)
        )
          .select("id")
          .single(),
      );
      form.reset();
      refresh((v) => v + 1);
      say("Entry saved.");
    } catch (err) {
      say(err.message);
    } finally {
      wait(false);
    }
  }
  return (
    <section className="panel">
      <h2>Revenue & referrals</h2>
      <p role="status">{message}</p>
      {report?.days === days && (
        <>
          <div className="facts">
            {[
              ["Current MRR", report.mrr],
              ["Current ARR", report.arr],
              ["Net receipts · " + days + " days", report.net],
            ].map(([k, v]) => (
              <div key={k}>
                {k}
                <strong>{kes(v)}</strong>
              </div>
            ))}
          </div>
          <p>
            MRR uses active recurring plans. ARR is MRR × 12. Net receipts
            include recorded payments less refunds. Quotes are excluded.
          </p>
          <div className="ck-scroll">
            <table>
              <thead>
                <tr>
                  {[
                    "First source",
                    "Sessions",
                    "Requests",
                    "Net KES",
                    "Monthly KES",
                  ].map((t) => (
                    <th key={t}>{t}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {report.rows.map((r) => (
                  <tr key={r.src}>
                    <td>{r.src}</td>
                    <td>{r.visits}</td>
                    <td>{r.bookings}</td>
                    <td>{kes(r.paid)}</td>
                    <td>{kes(r.mrr)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {!report.rows.length && (
            <p>No traffic or recorded revenue for this period.</p>
          )}
          <p>
            Sources come from the first visit in a browser session. Use
            ?ref=partner or ?utm_source=newsletter. Requests include all
            statuses. Missing attribution is shown separately.
          </p>
        </>
      )}
      <details>
        <summary>Manage ledger · latest 100 entries</summary>
        <p>
          Enter a unique non-personal reference for each payment, refund or
          plan. Record payments separately from plans. End dates are exclusive.
          Link a booking reference to use its recorded referral.
        </p>
        {[null, ...rows].map((r) => (
          <details key={r?.id || "new"} open={!r}>
            <summary>
              {r
                ? r.entry_ref + " · " + r.kind + " · " + kes(r.amount)
                : "New entry"}
            </summary>
            <form data-id={r?.id} className="fields" onSubmit={save}>
              <label>
                Entry reference
                <input
                  name="entry_ref"
                  required
                  maxLength={90}
                  readOnly={!!r}
                  defaultValue={r?.entry_ref}
                />
              </label>
              <label>
                Type
                <select name="kind" defaultValue={r?.kind || "receipt"}>
                  {["receipt", "refund", "monthly", "annual"].map((k) => (
                    <option key={k}>{k}</option>
                  ))}
                </select>
              </label>
              <label>
                Amount in KES
                <input
                  name="amount"
                  required
                  type="number"
                  min=".01"
                  step=".01"
                  defaultValue={r?.amount}
                />
              </label>
              <label>
                Start or transaction date
                <input
                  name="starts"
                  type="date"
                  required
                  defaultValue={r?.starts || today()}
                />
              </label>
              <label>
                Plan end
                <input name="ends" type="date" defaultValue={r?.ends || ""} />
              </label>
              <label>
                Booking reference
                <input name="booking_ref" defaultValue={r?.booking_ref || ""} />
              </label>
              <label>
                Fallback source
                <input
                  name="source"
                  maxLength={120}
                  defaultValue={r?.source || ""}
                />
              </label>
              <button className="btn" disabled={busy}>
                {r ? "Update entry" : "Record entry"}
              </button>
            </form>
          </details>
        ))}
      </details>
    </section>
  );
}
