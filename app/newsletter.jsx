"use client";
import { picture } from "../lib/pictures";
import { useState } from "react";
import { ArrowRight, Check, Mail } from "lucide-react";
import { call } from "../lib/session";
import { TentMark } from "./icons";

export default function Newsletter() {
  const [state, set] = useState("idle"),
    [error, say] = useState("");
  async function submit(e) {
    e.preventDefault();
    if (state === "busy") return;
    const mail = new FormData(e.currentTarget).get("email");
    set("busy");
    say("");
    try {
      await call("newsletter_subscribe", { mail, src: "home" });
      set("done");
    } catch (err) {
      say(err.message);
      set("idle");
    }
  }
  return (
    <section className="postcard" aria-labelledby="postcard-title">
      <div className="postcard-art">
        <img
          {...picture("/county-view-1.webp", "(max-width: 760px) 92vw, 640px")}
          alt=""
          width="640"
          height="424"
          loading="lazy"
        />
      </div>
      <div className="postcard-back">
        <div className="postcard-stamp" aria-hidden="true">
          <TentMark size={36} />
          <small>KENYA</small>
        </div>
        <svg className="postcard-mark" viewBox="0 0 120 70" aria-hidden="true">
          <circle cx="35" cy="35" r="30" />
          <circle cx="35" cy="35" r="22" />
          <path d="M68 22q9-6 17 0t17 0 17 0M68 35q9-6 17 0t17 0 17 0M68 48q9-6 17 0t17 0 17 0" />
        </svg>
        <h2 id="postcard-title">Postcards from the wild</h2>
        <p>New camps, weekend ideas and useful tips, sent to your email.</p>
        {state === "done" ? (
          <p className="postcard-done" role="status">
            <Check size={20} aria-hidden="true" /> You’re on the list. Karibu!
          </p>
        ) : (
          <form onSubmit={submit}>
            <label>
              <Mail size={18} aria-hidden="true" />
              <input
                type="email"
                name="email"
                required
                autoComplete="email"
                aria-label="Email address"
                placeholder="you@example.com"
              />
            </label>
            <button type="submit" disabled={state === "busy"}>
              {state === "busy" ? "Sending…" : "Subscribe"}
              <ArrowRight size={17} aria-hidden="true" />
            </button>
            {error && <p role="alert">{error}</p>}
          </form>
        )}
      </div>
    </section>
  );
}
