"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, Check, ShieldCheck } from "lucide-react";
import Link from "next/link";
import { db, read } from "../lib/data";
import { storeListingReceipt } from "../lib/guest-listing";

function Field({ name, label, values, change, ...props }) {
  return (
    <label>
      {label}
      <input
        {...props}
        name={name}
        value={values[name] || ""}
        onChange={change}
      />
    </label>
  );
}

export default function GuestApplication({ counties, seats }) {
  const [values, setValues] = useState({});
  const [preview, setPreview] = useState(false);
  const [receipt, setReceipt] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const request = useRef(null);
  const locked = useRef(false);
  const start = useRef(null);
  useEffect(() => {
    try {
      const draft = JSON.parse(
        sessionStorage.getItem("ck-guest-application") || "null",
      );
      if (draft?.values) {
        request.current = draft.receipt;
        queueMicrotask(() => setValues(draft.values));
      }
    } catch {
      // The form still works when browser storage is unavailable.
    }
  }, []);
  function saveDraft(fields) {
    try {
      sessionStorage.setItem(
        "ck-guest-application",
        JSON.stringify({ values: fields, receipt: request.current }),
      );
    } catch {
      // A draft is optional.
    }
  }
  const county = counties.find((item) => String(item.id) === values.county);
  const localSeats = seats.filter((seat) => seat.county_id === county?.id);
  const constituency = localSeats.find(
    (seat) => String(seat.id) === values.constituency,
  );
  const change = ({ target }) => {
    const fields = {
      ...values,
      [target.name]: target.value,
      ...(target.name === "county" ? { constituency: "" } : {}),
    };
    setValues(fields);
    saveDraft(fields);
  };
  const input = { values, change };
  function scrollToForm() {
    start.current?.scrollIntoView({ block: "start" });
  }

  function showPreview(event) {
    event.preventDefault();
    if (preview) return;
    setError("");
    setPreview(true);
    scrollToForm();
  }

  async function sendApplication() {
    if (locked.current) return;
    locked.current = true;
    setBusy(true);
    setError("");
    try {
      request.current ||= crypto.randomUUID();
      saveDraft(values);
      await read(
        db.rpc("ck_submit_guest_listing", {
          p: values,
          receipt: request.current,
        }),
      );
      storeListingReceipt(request.current);
      try {
        sessionStorage.removeItem("ck-guest-application");
      } catch {}
      setReceipt(request.current);
      scrollToForm();
    } catch (e) {
      setError(
        e.code === "PGRST202"
          ? "Listing submissions are temporarily unavailable. Your details are still here."
          : e.message || "Your listing could not be submitted. Try again.",
      );
    } finally {
      setBusy(false);
      locked.current = false;
    }
  }

  return (
    <section
      className="application-card"
      ref={start}
      aria-label="Campsite application"
    >
      {receipt ? (
        <div className="application-confirm">
          <div className="application-icon">
            <Check size={24} />
          </div>
          <h2>Listing submitted for review</h2>
          <p>
            Create a free account with <strong>{values.email}</strong> to manage
            your listing and add photos. Already have an account? Sign in with
            that email to link it.
          </p>
          <label>
            Save your listing receipt
            <input
              value={receipt}
              readOnly
              onFocus={(event) => event.target.select()}
            />
          </label>
          <div className="application-actions">
            <Link className="btn orange" href="/register?listing=1">
              Create an account <ArrowRight size={17} />
            </Link>
            <Link href="/login?listing=1">Sign in</Link>
          </div>
        </div>
      ) : (
        <form onSubmit={showPreview}>
          <ol className="application-steps" aria-label="Application steps">
            <li aria-current={!preview ? "step" : undefined}>
              1 · Your details
            </li>
            <li aria-current={preview ? "step" : undefined}>2 · Preview</li>
            <li>3 · Review</li>
          </ol>
          {preview ? (
            <>
              <h2>Preview your campsite</h2>
              <div className="application-preview">
                <span>
                  {[constituency?.name, county?.name]
                    .filter(Boolean)
                    .join(", ")}
                </span>
                <h3>{values.name}</h3>
                <p>{values.summary}</p>
                {values.description && <p>{values.description}</p>}
                <p>Camp phone · {values.phone}</p>
              </div>
              <p>
                <ShieldCheck size={17} /> Your contact email stays private. Your
                listing will be reviewed before it goes live.
              </p>
            </>
          ) : (
            <>
              <fieldset>
                <legend>Campsite details</legend>
                <div className="application-fields">
                  <Field
                    name="name"
                    label="Campsite name *"
                    required
                    minLength={3}
                    maxLength={120}
                    {...input}
                  />
                  <Field
                    name="business"
                    label="Business or host name *"
                    required
                    minLength={2}
                    maxLength={120}
                    {...input}
                  />
                  <label className="application-wide">
                    Short description *
                    <textarea
                      name="summary"
                      value={values.summary || ""}
                      onChange={change}
                      minLength={10}
                      maxLength={300}
                      required
                      rows={3}
                    />
                    <small>{(values.summary || "").length}/300</small>
                  </label>
                  <label className="application-wide">
                    About your campsite
                    <textarea
                      name="description"
                      value={values.description || ""}
                      onChange={change}
                      maxLength={6000}
                      rows={4}
                    />
                  </label>
                </div>
              </fieldset>
              <fieldset>
                <legend>Location</legend>
                <div className="application-fields">
                  <label>
                    County *
                    <select
                      name="county"
                      value={values.county || ""}
                      onChange={change}
                      required
                    >
                      <option value="">Choose a county</option>
                      {counties.map(({ id, name }) => (
                        <option key={id} value={id}>
                          {name}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label>
                    Constituency *
                    <select
                      name="constituency"
                      value={values.constituency || ""}
                      onChange={change}
                      required
                      disabled={!county}
                    >
                      <option value="">
                        {county
                          ? "Choose a constituency"
                          : "Choose a county first"}
                      </option>
                      {localSeats.map(({ id, name }) => (
                        <option key={id} value={id}>
                          {name}
                        </option>
                      ))}
                    </select>
                  </label>
                  <Field
                    name="town"
                    label="Town or area"
                    maxLength={120}
                    {...input}
                  />
                  <Field
                    name="address"
                    label="Address or directions landmark"
                    maxLength={200}
                    {...input}
                  />
                </div>
              </fieldset>
              <fieldset>
                <legend>Contact details</legend>
                <div className="application-fields">
                  <Field
                    name="email"
                    label="Your private email *"
                    type="email"
                    maxLength={254}
                    autoComplete="email"
                    required
                    {...input}
                  />
                  <Field
                    name="phone"
                    label="Public phone number *"
                    type="tel"
                    minLength={7}
                    maxLength={24}
                    required
                    {...input}
                  />
                  <Field
                    name="whatsapp"
                    label="WhatsApp number"
                    type="tel"
                    maxLength={24}
                    {...input}
                  />
                  <Field
                    name="website"
                    label="Website"
                    type="url"
                    maxLength={500}
                    placeholder="https://"
                    {...input}
                  />
                </div>
              </fieldset>
            </>
          )}
          <div className="application-actions">
            {preview && (
              <button
                className="application-back"
                type="button"
                disabled={busy}
                onClick={() => {
                  setPreview(false);
                  scrollToForm();
                }}
              >
                <ArrowLeft size={17} /> Edit details
              </button>
            )}
            <button
              className="btn orange"
              key={preview ? "submit" : "preview"}
              type={preview ? "button" : "submit"}
              onClick={preview ? sendApplication : undefined}
              disabled={busy}
            >
              {busy
                ? "Submitting…"
                : preview
                  ? "Submit for review"
                  : "Preview listing"}
              <ArrowRight size={17} />
            </button>
          </div>
          {error && (
            <p className="auth-message" role="alert">
              {error}
            </p>
          )}
        </form>
      )}
    </section>
  );
}
