"use client";
import { useEffect, useState } from "react";
import { ArrowRight, Check, Clock, FileCheck2, Upload } from "lucide-react";
import { db, read } from "../lib/data";
import { proofFile } from "../lib/upload";
import { claimError, claimPath, roles } from "../lib/claims";
import SignIn from "./sign-in";

async function load(camp) {
  const user = (await db.auth.getUser()).data.user;
  if (!user) return { user: null };
  const [mine, claims, profile] = await Promise.all([
    read(
      db
        .from("campsites")
        .select("id")
        .eq("id", camp.id)
        .eq("owner_id", user.id),
    ),
    read(
      db
        .from("listing_claims")
        .select("id,status,admin_note,created_at")
        .eq("campsite_id", camp.id)
        .eq("user_id", user.id)
        .order("created_at", { ascending: false }),
    ),
    read(
      db
        .from("profiles")
        .select("display_name")
        .eq("id", user.id)
        .maybeSingle(),
    ),
  ]);
  return { user, mine: mine.length > 0, last: claims[0], profile };
}
export default function ClaimForm({ camp, taken }) {
  const [state, set] = useState(null),
    [msg, say] = useState(""),
    [busy, wait] = useState(false),
    [file, choose] = useState(null);
  useEffect(() => {
    let live = true;
    load(camp)
      .then((next) => live && set(next))
      .catch((e) => live && set({ error: e.message }));
    return () => {
      live = false;
    };
  }, [camp]);
  async function submit(e) {
    e.preventDefault();
    if (busy) return;
    const v = Object.fromEntries(new FormData(e.currentTarget));
    wait(true);
    say("");
    let path = null;
    try {
      path = await proofFile(file, state.user.id);
      await read(
        db.from("listing_claims").insert({
          campsite_id: camp.id,
          user_id: state.user.id,
          role_at_camp: v.name.trim() + ", " + v.role,
          phone: v.phone.trim(),
          evidence: v.evidence.trim(),
          evidence_url: path,
        }),
      );
      set({ ...state, sent: true });
    } catch (err) {
      if (path) await db.storage.from("documents").remove([path]);
      say(claimError(err));
    } finally {
      wait(false);
    }
  }
  if (!state)
    return (
      <p className="claim-card" role="status">
        One moment…
      </p>
    );
  if (state.error)
    return (
      <p className="claim-card" role="alert">
        {state.error}
      </p>
    );
  if (state.mine)
    return (
      <Note icon={Check} title="You manage this camp">
        <a className="btn" href={"/account?listings=1&listing=" + camp.id}>
          Open my camp <ArrowRight size={17} aria-hidden="true" />
        </a>
      </Note>
    );
  if (taken)
    return (
      <Note icon={FileCheck2} title="This camp already has an owner">
        <p>
          Do you think this is wrong? Write to us with your proof and we will
          check.
        </p>
        <a
          className="btn"
          href={
            "mailto:campsitesinkenya@gmail.com?subject=" +
            encodeURIComponent("Who owns " + camp.name)
          }
        >
          Email us
        </a>
      </Note>
    );
  if (!state.user)
    return (
      <div className="claim-card">
        <SignIn
          title="First, sign in"
          start="up"
          returnTo={claimPath(camp.slug)}
        />
      </div>
    );
  if (state.sent || state.last?.status === "pending")
    return (
      <Note
        icon={Clock}
        title={state.sent ? "We got your request" : "We are checking"}
      >
        <p>
          We will check that you run {camp.name}. We may call you, or ask the
          camp on the number on its page. You will see the answer in your
          account.
        </p>
        <a className="btn" href="/account?listings=1">
          See my request <ArrowRight size={17} aria-hidden="true" />
        </a>
      </Note>
    );
  return (
    <form className="claim-card claim-form" onSubmit={submit}>
      {state.last?.status === "rejected" && (
        <p className="claim-no">
          <b>Your last request was turned down.</b>{" "}
          {state.last.admin_note || "We could not tell that the camp is yours."}{" "}
          You can send better proof below.
        </p>
      )}
      <label>
        Your name
        <input
          name="name"
          required
          minLength={2}
          maxLength={80}
          autoComplete="name"
          defaultValue={state.profile?.display_name || ""}
        />
      </label>
      <fieldset>
        <legend>What do you do at the camp?</legend>
        <div className="claim-roles">
          {roles.map((role, i) => (
            <label key={role}>
              <input
                type="radio"
                name="role"
                value={role}
                defaultChecked={i === 0}
              />
              <span>{role}</span>
            </label>
          ))}
        </div>
      </fieldset>
      <label>
        Your phone number
        <input
          name="phone"
          type="tel"
          required
          minLength={9}
          maxLength={20}
          autoComplete="tel"
          placeholder="0712 345 678"
        />
        <small>We may call or send a WhatsApp message to check.</small>
      </label>
      <label>
        How can we tell that the camp is yours?
        <textarea
          name="evidence"
          required
          minLength={10}
          maxLength={2000}
          rows={4}
          placeholder="For example: I am the owner. My name is on the business licence, and the number on the page is mine."
        />
      </label>
      <label className="claim-file">
        <span>
          <Upload size={20} aria-hidden="true" />
          {file ? file.name : "Add a proof file (you can skip this)"}
        </span>
        <input
          type="file"
          accept=".pdf,image/png,image/jpeg,image/webp"
          onChange={(e) => choose(e.target.files[0] || null)}
        />
        <small>
          A business licence, a bill or a photo of you at the camp’s sign. PDF
          or photo. Cover up anything we do not need. Only you and our team can
          open it.
        </small>
      </label>
      <label className="claim-sure">
        <input type="checkbox" required />
        <span>I own this camp, or the owner lets me manage its page.</span>
      </label>
      {msg && (
        <p className="field-error" role="alert">
          {msg}
        </p>
      )}
      <button className="btn orange" disabled={busy}>
        {busy ? "Sending…" : "Send my request"}{" "}
        <ArrowRight size={17} aria-hidden="true" />
      </button>
      <small>Signed in as {state.user.email}</small>
    </form>
  );
}
function Note({ icon: Icon, title, children }) {
  return (
    <div className="claim-card claim-note" role="status">
      <Icon size={30} aria-hidden="true" />
      <h2>{title}</h2>
      {children}
    </div>
  );
}
