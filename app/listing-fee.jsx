"use client";
import { useState, useEffect } from "react";
import { db } from "../lib/data";
import { attribution, kes } from "../lib/growth";
async function request(camp, action) {
  const {
    data: { session },
  } = await db.auth.getSession();
  if (!session) throw Error("Sign in again.");
  const result = await fetch("/api/paystack", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: "Bearer " + session.access_token,
    },
    body: JSON.stringify({
      camp,
      action,
      source: action === "start" ? attribution() : undefined,
    }),
  });
  return result.json();
}
export default function ListingFee({ camp }) {
  const [state, set] = useState(null),
    [busy, wait] = useState(false);
  useEffect(() => {
    let active = true;
    request(camp, "status")
      .then((r) => {
        if (active) set(r);
      })
      .catch(() => {
        if (active) set({ error: "Unable to check fee status." });
      });
    return () => {
      active = false;
    };
  }, [camp]);
  async function run(action) {
    wait(true);
    try {
      const result = await request(camp, action);
      if (result.checkout) window.location.assign(result.checkout);
      else set(result);
    } catch {
      set({ error: "Unable to verify payment. Check again before retrying." });
    } finally {
      wait(false);
    }
  }
  if (!state || state.disabled) return null;
  return (
    <section className="panel stack">
      <h3>
        Lifetime · one payment {state.mode === "test" ? "· Test mode" : ""}
      </h3>
      <p role="status">
        {state.error ||
          kes(state.amount / 100) +
            (state.paid
              ? " · Paid"
              : state.pending
                ? " · Awaiting verification"
                : "")}
      </p>
      {!state.paid && (
        <>
          <p>
            Permanent benefits for one campsite. The first 15 distinct paying
            hosts get a founding badge. No subscription. Listing approval is
            separate.
          </p>
          {!state.error && (
            <button
              className="btn"
              type="button"
              disabled={busy}
              onClick={() => run("start")}
            >
              {state.pending ? "Resume Paystack checkout" : "Pay with Paystack"}
            </button>
          )}
          <button type="button" disabled={busy} onClick={() => run("check")}>
            Check payment status
          </button>
        </>
      )}
    </section>
  );
}
