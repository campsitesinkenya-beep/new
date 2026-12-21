"use client";
import { useEffect, useState } from "react";
import { ArrowRight, Check, LogOut } from "lucide-react";
import { db } from "../lib/data";
import { attachGuestListing, listingReceipt } from "../lib/guest-listing";
import SignIn from "./sign-in";

export default function AccountEntry({ mode, listing }) {
  const [user, setUser] = useState(undefined);
  useEffect(() => {
    let live = true;
    db.auth.getSession().then(({ data }) => {
      if (live) setUser(data.session?.user || null);
    });
    return () => {
      live = false;
    };
  }, []);
  const after = listing ? "/login?listing=1" : "/account";
  return (
    <div className="sign-in-page">
      {user === undefined ? (
        <p className="sign-in" role="status">
          One moment…
        </p>
      ) : mode === "out" ? (
        <SignOut user={user} />
      ) : !user ? (
        <SignIn
          start={mode}
          title={listing ? "Sign in to manage your campsite" : undefined}
          returnTo={after}
          onDone={(next) => (listing ? setUser(next) : location.assign(after))}
        />
      ) : listing ? (
        <LinkListing user={user} />
      ) : (
        <div className="sign-in">
          <h2>You’re signed in</h2>
          <p>{user.email}</p>
          <a className="btn" href="/account">
            Open my account <ArrowRight size={17} aria-hidden="true" />
          </a>
        </div>
      )}
      <div className="sign-in-art">
        <p>Save camps, plan trips and keep every booking in one place.</p>
      </div>
    </div>
  );
}
function SignOut({ user }) {
  const [msg, say] = useState("");
  return (
    <div className="sign-in">
      <h2>{user ? "Sign out?" : "You’re signed out"}</h2>
      {user && (
        <button
          type="button"
          className="btn"
          onClick={async () => {
            const { error } = await db.auth.signOut({ scope: "local" });
            if (error) return say(error.message);
            location.assign(new URL("/", location.origin).href);
          }}
        >
          <LogOut size={17} aria-hidden="true" /> Sign out
        </button>
      )}
      {msg && <p className="field-error">{msg}</p>}
      <a href={user ? "/account" : "/login"}>
        {user ? "Stay signed in" : "Sign in again"}
      </a>
    </div>
  );
}
function LinkListing({ user }) {
  const [receipt, setReceipt] = useState(() => listingReceipt()),
    [msg, say] = useState(""),
    [busy, wait] = useState(false);
  async function submit(e) {
    e.preventDefault();
    if (busy) return;
    wait(true);
    say("");
    try {
      const camp = await attachGuestListing(receipt.trim());
      location.assign("/account?listings=1&listing=" + camp);
    } catch (err) {
      say(err.message);
      wait(false);
    }
  }
  return (
    <form className="sign-in" onSubmit={submit}>
      <h2>Link your campsite</h2>
      <p>
        <Check size={16} aria-hidden="true" /> Signed in as {user.email}. This
        must be the email you gave with the listing.
      </p>
      <label>
        Listing receipt
        <input
          value={receipt}
          onChange={(e) => setReceipt(e.target.value)}
          maxLength={36}
          required
        />
        <small>It was on the last screen when you sent your camp.</small>
      </label>
      {msg && (
        <p className="field-error" role="alert">
          {msg}
        </p>
      )}
      <button type="submit" className="btn" disabled={busy}>
        {busy ? "Linking…" : "Link campsite"}{" "}
        <ArrowRight size={17} aria-hidden="true" />
      </button>
      <a href="/sign-out">Use a different account</a>
    </form>
  );
}
