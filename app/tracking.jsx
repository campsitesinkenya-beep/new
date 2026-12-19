"use client";
import { useEffect, useState } from "react";
import { db, read, today } from "../lib/data";
import { parseReceipt, statuses, receiptPath } from "../lib/stays";
export function Receipt({ value }) {
  const [copied, set] = useState(false);
  const url = location.origin + receiptPath(value);
  return (
    <section className="panel stack receipt">
      <h3>Request received</h3>
      <strong>{value.reference}</strong>
      <p>
        Your stay is awaiting confirmation. Save this private link to check the
        status. Anyone with the link can view your stay and cancel a guest
        request.
      </p>
      <a href={url}>Track request →</a>
      <button
        type="button"
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(url);
            set(true);
          } catch {
            prompt("Copy this private link", url);
          }
        }}
      >
        {copied ? "Link copied" : "Copy private link"}
      </button>
      <small>No payment was taken. No email will be sent.</small>
    </section>
  );
}
export default function Tracking() {
  const [booking, set] = useState(null),
    [msg, say] = useState(""),
    [busy, wait] = useState(false);
  useEffect(() => {
    const reset = () => {
      set(null);
      say("");
    };
    window.addEventListener("hashchange", reset);
    return () => window.removeEventListener("hashchange", reset);
  }, []);
  async function check(cancel = false) {
    const key = parseReceipt(location.hash);
    if (!key)
      return say("Open the complete private link from your booking request.");
    if (cancel && !confirm("Cancel this stay? This cannot be undone.")) return;
    wait(true);
    say("");
    try {
      if (cancel) await read(db.rpc("cancel_guest_stay", key));
      const result = await read(db.rpc("stay_status", key));
      if (!result) throw Error("Request not found. Check your private link.");
      set(result);
    } catch (e) {
      set(null);
      say(e.message);
    } finally {
      wait(false);
    }
  }
  useEffect(() => {
    const load = () => check();
    const t = setTimeout(load, 0);
    window.addEventListener("hashchange", load);
    return () => {
      clearTimeout(t);
      window.removeEventListener("hashchange", load);
    };
  }, []);
  return (
    <main className="prose">
      <h1>Track your stay</h1>
      <section className="panel stack">
        <p role="status">{busy ? "Checking…" : msg}</p>
        {booking && (
          <>
            <small>{booking.reference}</small>
            <h2>{booking.camp}</h2>
            <strong>{statuses[booking.status]}</strong>
            <p>
              Check in {booking.check_in} · Check out {booking.check_out}
            </p>
            {booking.note && <p>Host note · {booking.note}</p>}
            {booking.status === "requested" && (
              <p>Wait for the host to confirm before travelling.</p>
            )}
            {booking.guest ? (
              ["requested", "accepted"].includes(booking.status) &&
              (booking.status === "requested" ||
                booking.check_out > today()) && (
                <button disabled={busy} onClick={() => check(true)}>
                  Cancel stay
                </button>
              )
            ) : (
              <a href="/account?bookings=1">Manage in your account →</a>
            )}
          </>
        )}
        <button disabled={busy} onClick={() => check()}>
          Refresh status
        </button>
        <a href="/account?bookings=1">Find signed-in bookings</a>
      </section>
    </main>
  );
}
