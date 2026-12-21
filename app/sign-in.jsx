"use client";
import { useEffect, useState } from "react";
import { ArrowRight, Eye, EyeOff, MailCheck } from "lucide-react";
import { db } from "../lib/data";

const copy = {
  in: ["Sign in", "Welcome back"],
  up: ["Create account", "Create your free account"],
  reset: ["Email me a reset link", "Reset your password"],
};
// The button appears once Google is switched on in Supabase.
let providers;
const googleReady = () =>
  (providers ??= fetch("/api/backend/auth/v1/settings", { credentials: "omit" })
    .then((r) => (r.ok ? r.json() : {}))
    .then((x) => Boolean(x.external?.google))
    .catch(() => false));

export default function SignIn({ onDone, start = "in", title, returnTo }) {
  const [mode, go] = useState(start),
    [msg, say] = useState(""),
    [sent, mark] = useState(""),
    [busy, wait] = useState(false),
    [shown, show] = useState(false),
    [google, setGoogle] = useState(false);
  useEffect(() => {
    let live = true;
    googleReady().then((on) => live && setGoogle(on));
    return () => {
      live = false;
    };
  }, []);
  async function withGoogle() {
    wait(true);
    say("");
    const { error } = await db.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: location.origin + (returnTo || "/account") },
    });
    if (error) {
      say(error.message);
      wait(false);
    }
  }
  const change = (next) => {
    go(next);
    say("");
    mark("");
  };
  async function submit(e) {
    e.preventDefault();
    if (busy) return;
    const { email, password } = Object.fromEntries(
      new FormData(e.currentTarget),
    );
    wait(true);
    say("");
    try {
      const { data, error } =
        mode === "reset"
          ? await db.auth.resetPasswordForEmail(email, {
              redirectTo: location.origin + "/reset",
            })
          : mode === "up"
            ? await db.auth.signUp({
                email,
                password,
                ...(returnTo
                  ? { options: { emailRedirectTo: location.origin + returnTo } }
                  : {}),
              })
            : await db.auth.signInWithPassword({ email, password });
      if (error) throw error;
      if (mode === "reset" || (mode === "up" && !data.session))
        return mark(email);
      if (onDone) onDone(data.user);
      else location.reload();
    } catch (err) {
      say(err.message);
    } finally {
      wait(false);
    }
  }
  if (sent)
    return (
      <div className="sign-in sign-in-sent" role="status">
        <MailCheck size={34} aria-hidden="true" />
        <h2>Check your email</h2>
        <p>
          We sent a link to <b>{sent}</b>. Open it on this device to continue.
        </p>
        <button
          type="button"
          className="text-button"
          onClick={() => change("in")}
        >
          Back to sign in
        </button>
      </div>
    );
  return (
    <form className="sign-in" onSubmit={submit}>
      <h2>{title || copy[mode][1]}</h2>
      {mode !== "reset" && (
        <div className="sign-in-tabs" role="group" aria-label="Account">
          {["in", "up"].map((key) => (
            <button
              type="button"
              key={key}
              aria-pressed={mode === key}
              onClick={() => change(key)}
            >
              {key === "in" ? "Sign in" : "New account"}
            </button>
          ))}
        </div>
      )}
      {google && mode !== "reset" && (
        <>
          <button
            type="button"
            className="google-button"
            disabled={busy}
            onClick={withGoogle}
          >
            <img src="/brands/google.svg" alt="" width="20" height="20" />
            Continue with Google
          </button>
          <span className="sign-in-or">or use your email</span>
        </>
      )}
      <label>
        Email
        <input type="email" name="email" required autoComplete="email" />
      </label>
      {mode !== "reset" && (
        <label>
          Password
          <span className="sign-in-password">
            <input
              type={shown ? "text" : "password"}
              name="password"
              required
              minLength={mode === "up" ? 8 : undefined}
              autoComplete={mode === "up" ? "new-password" : "current-password"}
            />
            <button
              type="button"
              className="icon-button"
              aria-label={shown ? "Hide password" : "Show password"}
              onClick={() => show(!shown)}
            >
              {shown ? <EyeOff size={18} /> : <Eye size={18} />}
            </button>
          </span>
          {mode === "up" && <small>Use 8 characters or more.</small>}
        </label>
      )}
      {msg && (
        <p className="field-error" role="alert">
          {msg}
        </p>
      )}
      <button type="submit" className="btn" disabled={busy}>
        {busy ? "One moment…" : copy[mode][0]}
        <ArrowRight size={17} aria-hidden="true" />
      </button>
      <button
        type="button"
        className="text-button"
        onClick={() => change(mode === "reset" ? "in" : "reset")}
      >
        {mode === "reset" ? "Back to sign in" : "Forgot your password?"}
      </button>
    </form>
  );
}
