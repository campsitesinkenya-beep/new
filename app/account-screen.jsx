"use client";

import Link from "next/link";
import {
  ArrowRight,
  KeyRound,
  LogOut,
  ShieldCheck,
  TentTree,
  UserRound,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { db } from "../lib/data";
import { attachGuestListing, listingReceipt } from "../lib/guest-listing";

const screens = {
  login: [
    "Welcome back",
    "Sign in to see your saved camps, requests and listings.",
    "Sign in",
    UserRound,
  ],
  register: [
    "Create your account",
    "Save camps, send booking requests and manage your listings.",
    "Create account",
    TentTree,
  ],
  recover: [
    "Reset your password",
    "Enter your email and we’ll send a password reset link.",
    "Send reset link",
    KeyRound,
  ],
  reset: [
    "Choose a new password",
    "Enter a new password for your Camp Kenya account.",
    "Save password",
    KeyRound,
  ],
  logout: [
    "Sign out of Camp Kenya?",
    "You can sign back in any time to see your saved camps and listings.",
    "Sign out",
    LogOut,
  ],
};

export default function AccountScreen({ mode = "login", listing = false }) {
  const [title, subtitle, label, Icon] = screens[mode];
  const [user, setUser] = useState(null);
  const [receipt, setReceipt] = useState("");
  const [notice, setNotice] = useState(null);
  const [busy, setBusy] = useState(false);
  const locked = useRef(false);
  const next = listing ? "?listing=1" : "";

  useEffect(() => {
    const { data } = db.auth.onAuthStateChange((_, session) =>
      setUser(session?.user || null),
    );
    if (listing) {
      const saved = listingReceipt();
      if (saved) queueMicrotask(() => setReceipt(saved));
    }
    return () => data.subscription.unsubscribe();
  }, [listing]);

  async function submit(event) {
    event.preventDefault();
    if (locked.current) return;
    locked.current = true;
    setBusy(true);
    setNotice(null);
    const form = new FormData(event.currentTarget);
    const email = String(form.get("email") || "").trim();
    const password = String(form.get("password") || "");
    try {
      if (mode === "logout") {
        const { error } = await db.auth.signOut({ scope: "local" });
        if (error) throw error;
        location.assign(
          new URL(listing ? "/login?listing=1" : "/", location.origin).href,
        );
        return;
      }
      if (mode === "recover") {
        const { error } = await db.auth.resetPasswordForEmail(email, {
          redirectTo: location.origin + "/reset",
        });
        if (error) throw error;
        setNotice({
          text: "If that email is registered, a reset link is on its way.",
        });
        return;
      }
      if (mode === "reset") {
        const { error } = await db.auth.updateUser({ password });
        if (error) throw error;
        location.assign(new URL("/account", location.origin).href);
        return;
      }
      if (!user) {
        const response =
          mode === "register"
            ? await db.auth.signUp({
                email,
                password,
                options: {
                  data: { full_name: String(form.get("name") || "").trim() },
                  emailRedirectTo: location.origin + "/login" + next,
                },
              })
            : await db.auth.signInWithPassword({ email, password });
        if (response.error) throw response.error;
        if (!response.data.session) {
          setNotice({
            text: "Check your inbox to confirm your email, then return to Camp Kenya.",
          });
          return;
        }
      }
      if (listing) {
        await attachGuestListing(receipt || listingReceipt());
        location.assign(new URL("/account?listings=1", location.origin).href);
        return;
      }
      location.assign(new URL("/account", location.origin).href);
    } catch (e) {
      setNotice({
        error: true,
        text: e.message || "Something went wrong. Please try again.",
      });
    } finally {
      locked.current = false;
      setBusy(false);
    }
  }

  const accountForm = mode === "login" || mode === "register";
  return (
    <section className="auth-screen" aria-labelledby="auth-title">
      <div className="auth-photo">
        <img src="/county-view-2.webp" alt="" width="800" height="650" />
        <div>
          <TentTree size={28} aria-hidden="true" />
          <strong>Camp Kenya</strong>
          <p>Find your next night outdoors.</p>
        </div>
      </div>
      <div className="auth-body">
        <div className="application-icon">
          <Icon size={24} aria-hidden="true" />
        </div>
        <h1 id="auth-title">
          {user && listing && accountForm ? "Link your campsite" : title}
        </h1>
        <p>
          {listing && accountForm
            ? "Use the email address from your listing application to manage your campsite."
            : subtitle}
        </p>
        <form onSubmit={submit}>
          {accountForm && !user && mode === "register" && (
            <label>
              Full name
              <input name="name" autoComplete="name" maxLength={80} required />
            </label>
          )}
          {((accountForm && !user) || mode === "recover") && (
            <label>
              Email address
              <input
                type="email"
                autoComplete="email"
                name="email"
                required
                maxLength={254}
              />
            </label>
          )}
          {((accountForm && !user) || mode === "reset") && (
            <label>
              Password
              <input
                type="password"
                name="password"
                autoComplete={
                  mode === "login" ? "current-password" : "new-password"
                }
                minLength={mode === "login" ? undefined : 8}
                required
              />
            </label>
          )}
          {listing && accountForm && (
            <label>
              Listing receipt
              <input
                value={receipt}
                onChange={(event) => setReceipt(event.target.value)}
                placeholder="From your submission confirmation"
                maxLength={36}
                required
              />
            </label>
          )}
          {mode === "register" && !user && (
            <small>
              By creating an account you agree to our{" "}
              <Link href="/terms">terms</Link> and{" "}
              <Link href="/privacy">privacy policy</Link>.
            </small>
          )}
          {mode === "login" && !user && (
            <Link className="auth-help" href="/forgot-password">
              Forgot password?
            </Link>
          )}
          <button type="submit" className="btn orange" disabled={busy}>
            {busy
              ? "Please wait…"
              : user && accountForm
                ? listing
                  ? "Link campsite"
                  : "Open my account"
                : label}
            <ArrowRight size={17} aria-hidden="true" />
          </button>
          {notice && (
            <p
              className="auth-message"
              role={notice.error ? "alert" : "status"}
            >
              {notice.text}
            </p>
          )}
        </form>
        <div className="auth-links">
          {mode === "login" && !user && (
            <p>
              New to Camp Kenya?{" "}
              <Link href={"/register" + next}>Create an account</Link>
            </p>
          )}
          {mode === "register" && !user && (
            <p>
              Already have an account?{" "}
              <Link href={"/login" + next}>Sign in</Link>
            </p>
          )}
          {accountForm && user && listing && (
            <p>
              Signed in as {user.email}.{" "}
              <Link href="/sign-out?listing=1">Switch account</Link>
            </p>
          )}
          {(mode === "recover" || mode === "reset") && (
            <Link href="/login">Back to sign in</Link>
          )}
          {mode === "logout" && <Link href="/account">Stay signed in</Link>}
        </div>
        {listing && accountForm && (
          <small className="auth-protection">
            <ShieldCheck size={15} /> Your application is already submitted.
          </small>
        )}
      </div>
    </section>
  );
}
