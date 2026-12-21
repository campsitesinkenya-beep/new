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
        if (active) set({ error: "We could not check the payment." });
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
      set({
        error:
          "We could not check the payment. Check again before you pay again.",
      });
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
                ? " · Waiting for the payment to be checked"
                : "")}
      </p>
      {!state.paid && (
        <>
          <p>
            Extras for one campsite that last. The first 15 hosts to pay get a
            founding badge. You pay once. We still have to approve your listing.
          </p>
          {!state.error && (
            <button
              className="btn"
              type="button"
              disabled={busy}
              onClick={() => run("start")}
            >
              {state.pending ? "Go back to Paystack" : "Pay with Paystack"}
            </button>
          )}
          <button type="button" disabled={busy} onClick={() => run("check")}>
            Check my payment
          </button>
        </>
      )}
    </section>
  );
}
