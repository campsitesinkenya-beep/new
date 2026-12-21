"use client";
import { useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Cloud,
  LocateFixed,
  MapPin,
  Phone,
  RotateCcw,
  Save,
  Smartphone,
  Sparkles,
} from "lucide-react";
import { artwork, db, read } from "../lib/data";
import {
  details,
  DRAFT_KEY,
  filled,
  fromRow,
  nextStep,
  pickDraft,
  pin,
  problems,
  progress,
  RATE_LABEL,
  rate,
  steps,
  tips,
} from "../lib/listing-draft";
import { guestUnavailable, storeListingReceipt } from "../lib/guest-listing";
import { CampIcon } from "./icons";
import ListingScene from "./listing-scene";
import SignIn from "./sign-in";

const relations = [
  ["categories", "campsite_categories", "category_id"],
  ["amenities", "campsite_amenities", "amenity_id"],
  ["activities", "campsite_activities", "activity_id"],
];
const units = [
  ["person", "per person"],
  ["tent", "per tent"],
  ["night", "per night"],
  ["vehicle", "per vehicle"],
  ["group", "per group"],
];
const intros = [
  ["What’s your camp called?", "Start with the name campers will search for."],
  [
    "Where will campers find you?",
    "This puts you in the right county results.",
  ],
  [
    "What’s a night there like?",
    "All optional, but it helps campers choose you.",
  ],
  [
    "How do campers reach you?",
    "Campers contact you directly. We take no share.",
  ],
  ["Your camp is ready to send", "Have a last look, then send it for review."],
];

const local = {
  get() {
    try {
      return JSON.parse(window.localStorage.getItem(DRAFT_KEY));
    } catch {
      return null;
    }
  },
  set(draft) {
    try {
      window.localStorage.setItem(DRAFT_KEY, JSON.stringify(draft));
      return true;
    } catch {
      return false;
    }
  },
  clear() {
    try {
      window.localStorage.removeItem(DRAFT_KEY);
    } catch {}
  },
};
async function lookups() {
  const [counties, seats, categories, amenities, activities] =
    await Promise.all([
      read(db.from("counties").select("id,name").order("name")),
      read(db.from("constituencies").select("id,name,county_id").order("name")),
      ...["camping_categories", "amenities", "activities"].map((table) =>
        read(db.from(table).select("id,name,slug").order("sort")),
      ),
    ]);
  return { counties, seats, categories, amenities, activities };
}
async function accountDraft(user, wanted) {
  let query = db
    .from("campsites")
    .select(
      "*,campsite_categories(category_id),campsite_amenities(amenity_id),campsite_activities(activity_id),campsite_prices(label,amount,unit)",
    )
    .eq("owner_id", user.id)
    .eq("status", "draft");
  if (wanted) query = query.eq("id", wanted);
  const [rows, business] = await Promise.all([
    read(query.order("updated_at", { ascending: false }).limit(1)),
    read(
      db
        .from("campsite_owners")
        .select("business_name,business_phone,business_email")
        .eq("user_id", user.id)
        .maybeSingle(),
    ),
  ]);
  const row = rows[0];
  return {
    business,
    draft: row && {
      id: row.id,
      savedAt: row.updated_at,
      values: fromRow(row, business || {}),
    },
  };
}
// Saves a private draft row, then its choices and starting rate.
async function saveToAccount(user, id, v) {
  const row = details(v);
  const saved =
    id &&
    (await read(
      db
        .from("campsites")
        .update(row)
        .eq("id", id)
        .eq("owner_id", user.id)
        .eq("status", "draft")
        .select("id,updated_at")
        .maybeSingle(),
    ));
  const camp =
    saved ||
    (await read(
      db
        .from("campsites")
        .insert({ ...row, owner_id: user.id, slug: "", status: "draft" })
        .select("id,updated_at")
        .single(),
    ));
  return camp;
}
async function saveExtras(user, id, v) {
  for (const [key, table, column] of relations) {
    await read(db.from(table).delete().eq("campsite_id", id));
    if (v[key]?.length)
      await read(
        db
          .from(table)
          .insert(v[key].map((x) => ({ campsite_id: id, [column]: x }))),
      );
  }
  const price = rate(v);
  await read(
    db
      .from("campsite_prices")
      .delete()
      .eq("campsite_id", id)
      .eq("label", RATE_LABEL),
  );
  if (price)
    await read(
      db.from("campsite_prices").insert({ ...price, campsite_id: id }),
    );
  if (filled("business_name", v))
    await read(
      db.from("campsite_owners").upsert(
        {
          user_id: user.id,
          business_name: v.business_name.trim(),
          business_phone: v.business_phone || v.phone || null,
          business_email: problems(3, v).business_email
            ? null
            : v.business_email || null,
        },
        { onConflict: "user_id" },
      ),
    );
}

function Field({ id, label, hint, error, optional, wide, count, children }) {
  return (
    <div className={"lw-field" + (wide ? " is-wide" : "")}>
      <label htmlFor={"lw-" + id}>
        {label} {optional && <i>Optional</i>}
      </label>
      {children}
      {error ? (
        <p className="field-error" id={"lw-" + id + "-note"}>
          {error}
        </p>
      ) : (
        (hint || count) && (
          <p className="lw-hint" id={"lw-" + id + "-note"}>
            <span>{hint}</span>
            {count && <span>{count}</span>}
          </p>
        )
      )}
    </div>
  );
}
function Picks({ id, title, note, items, chosen = [], toggle, error }) {
  return (
    <fieldset className="lw-picks" id={"lw-" + id} tabIndex={-1}>
      <legend>{title}</legend>
      {error ? (
        <p className="field-error">{error}</p>
      ) : (
        note && <p className="lw-hint">{note}</p>
      )}
      <div>
        {items.map((x) => (
          <button
            type="button"
            key={x.id}
            aria-pressed={chosen.includes(x.id)}
            onClick={() => toggle(id, x.id)}
          >
            <CampIcon slug={x.slug} size={19} />
            {x.name.replace(/ Camping$/, "")}
          </button>
        ))}
      </div>
    </fieldset>
  );
}

export default function ListingWizard() {
  const [ready, setReady] = useState(null),
    [user, setUser] = useState(null),
    [step, setStep] = useState(0),
    [v, setValues] = useState({}),
    [errors, setErrors] = useState({}),
    [id, setId] = useState(null),
    [status, say] = useState(""),
    [notice, setNotice] = useState(""),
    [fail, setFail] = useState(""),
    [busy, wait] = useState(false),
    [cheer, setCheer] = useState(""),
    [asking, ask] = useState(false),
    [sent, setSent] = useState(null),
    [guest, setGuest] = useState(true);
  const guestReceipt = useRef(null),
    top = useRef(null),
    first = useRef(true);

  useEffect(() => {
    let live = true;
    async function load() {
      const wanted = new URLSearchParams(location.search).get("draft");
      const [data, session] = await Promise.all([
        lookups(),
        db.auth.getSession(),
      ]);
      const account = session.data.session?.user || null;
      // A dropped connection to the account copy must not hide the local one.
      const cloud = account
        ? await accountDraft(account, wanted).catch(() => ({}))
        : {};
      if (!live) return;
      const onDevice = local.get();
      const draft =
        wanted && cloud.draft && onDevice?.id !== wanted
          ? cloud.draft
          : pickDraft(onDevice, cloud.draft);
      const values = { ...(cloud.business || {}), ...(draft?.values || {}) };
      setUser(account);
      setValues(values);
      setId(draft?.id || null);
      setReady(data);
      if (draft) {
        setStep(Math.min(draft.step ?? nextStep(values), nextStep(values)));
        setNotice(values.name || "your camp");
        say(draft === cloud.draft ? "account" : "device");
      }
    }
    load().catch((e) => live && setFail(e.message));
    return () => {
      live = false;
    };
  }, []);

  useEffect(() => {
    if (!cheer) return;
    const timer = setTimeout(() => setCheer(""), 3200);
    return () => clearTimeout(timer);
  }, [cheer]);
  useEffect(() => {
    if (!ready) return;
    if (first.current) {
      first.current = false;
      return;
    }
    top.current?.focus({ preventScroll: true });
    document.querySelector(".lw-stage")?.scrollIntoView({ block: "start" });
  }, [step, ready, sent]);

  function keep(values, at = step, draftId = id) {
    const ok = local.set({
      values,
      step: at,
      id: draftId,
      savedAt: new Date().toISOString(),
    });
    say(ok ? "device" : "off");
  }
  function change(patch) {
    const next = { ...v, ...patch };
    setValues(next);
    const cleared = { ...errors };
    for (const key of Object.keys(patch)) delete cleared[key];
    if ("lat" in patch || "lng" in patch) delete cleared.pin;
    setErrors(cleared);
    keep(next);
  }
  const bind = (key) => ({
    id: "lw-" + key,
    name: key,
    value: v[key] ?? "",
    "aria-invalid": errors[key] ? true : undefined,
    "aria-describedby": "lw-" + key + "-note",
    onChange: (e) => change({ [key]: e.target.value }),
  });
  const toggle = (key, value) => {
    const old = v[key] || [];
    change({
      [key]: old.includes(value)
        ? old.filter((x) => x !== value)
        : [...old, value],
    });
  };
  // Best effort between steps; the copy on this device is always kept first.
  async function sync(account, values, at) {
    if (!account || !filled("name", values)) return false;
    try {
      const camp = await saveToAccount(account, id, values);
      setId(camp.id);
      keep(values, at, camp.id);
      await saveExtras(account, camp.id, values);
      say("account");
      return true;
    } catch {
      return false;
    }
  }
  function check(at) {
    const found = problems(at, v);
    setErrors(found);
    const key = Object.keys(found)[0];
    if (!key) return true;
    requestAnimationFrame(() =>
      document.getElementById("lw-" + (key === "pin" ? "lat" : key))?.focus(),
    );
    return false;
  }
  async function forward() {
    if (busy || !check(step)) return;
    const next = step + 1;
    setCheer(steps[step].done);
    setNotice("");
    keep(v, next);
    setStep(next);
    if (user) {
      wait(true);
      await sync(user, v, next);
      wait(false);
    }
  }
  function visit(at) {
    if (busy || at === step || at > nextStep(v)) return;
    setErrors({});
    setNotice("");
    keep(v, at);
    setStep(at);
  }
  async function later() {
    if (!user) {
      keep(v);
      return ask(true);
    }
    wait(true);
    const ok = await sync(user, v, step);
    wait(false);
    setFail(
      ok
        ? ""
        : filled("name", v)
          ? "We couldn’t reach your account. Your draft is safe on this device."
          : "Add the campsite name first, then we can save it to your account.",
    );
    if (ok) setCheer("Saved to your account");
  }
  async function reset() {
    if (!confirm("Clear this draft and start again? This can’t be undone."))
      return;
    wait(true);
    try {
      if (id && user)
        await read(
          db
            .from("campsites")
            .delete()
            .eq("id", id)
            .eq("owner_id", user.id)
            .eq("status", "draft"),
        );
      local.clear();
      setValues({});
      setId(null);
      setErrors({});
      setNotice("");
      setFail("");
      say("");
      setStep(0);
    } catch (e) {
      setFail(e.message);
    } finally {
      wait(false);
    }
  }
  async function signedIn(account) {
    setUser(account);
    ask(false);
    wait(true);
    const ok = await sync(account, v, step);
    wait(false);
    if (ok) setCheer("Saved to your account");
    else
      setFail(
        filled("name", v)
          ? "You’re signed in, but we couldn’t save to your account. Your draft is safe on this device."
          : "You’re signed in. Add the campsite name and we’ll save it to your account.",
      );
  }
  // Sends the listing for review first; the account can come later.
  async function sendAsGuest(email) {
    if (busy) return;
    wait(true);
    setFail("");
    const price = rate(v);
    const row = details(v);
    const receipt = (guestReceipt.current ||= crypto.randomUUID());
    try {
      await read(
        db.rpc("ck_submit_guest_listing", {
          receipt,
          p: {
            ...Object.fromEntries(
              Object.entries(row).filter(([, x]) => x !== null),
            ),
            email,
            business: v.business_name.trim(),
            county: v.county_id,
            constituency: v.constituency_id,
            categories: v.categories || [],
            amenities: v.amenities || [],
            activities: v.activities || [],
            ...(price ? { rate: price.amount, rate_unit: price.unit } : {}),
          },
        }),
      );
      storeListingReceipt(receipt);
      local.clear();
      setSent({ name: v.name, receipt, email });
    } catch (e) {
      if (guestUnavailable(e)) setGuest(false);
      setFail(
        guestUnavailable(e)
          ? "Create a free account to send this one. Your answers are all still here."
          : e.message + " Your draft is still saved.",
      );
    } finally {
      wait(false);
    }
  }
  async function send() {
    if (busy) return;
    const at = nextStep(v);
    if (at < steps.length - 1) {
      setStep(at);
      setErrors(problems(at, v));
      return;
    }
    wait(true);
    setFail("");
    try {
      await read(db.rpc("become_owner"));
      const camp = await saveToAccount(user, id, v);
      setId(camp.id);
      keep(v, step, camp.id);
      await saveExtras(user, camp.id, v);
      await read(
        db
          .from("campsites")
          .update({ status: "pending" })
          .eq("id", camp.id)
          .eq("owner_id", user.id)
          .select("id")
          .single(),
      );
      local.clear();
      setSent({ id: camp.id, name: v.name });
    } catch (e) {
      setFail(e.message + " Your draft is still saved.");
    } finally {
      wait(false);
    }
  }

  if (!ready)
    return (
      <div className="lw-loading" role="status">
        {fail || "Setting up camp…"}
      </div>
    );

  const percent = progress(v),
    reachable = nextStep(v);
  const done = steps.map((_, i) =>
    i === 4
      ? Boolean(sent)
      : i < Math.max(step, 0) && i < reachable + 1
        ? !Object.keys(problems(i, v)).length
        : i < step,
  );
  const named = (list, ids = []) =>
    ids.map((x) => list.find((y) => y.id === x)).filter(Boolean);
  const chosen = named(ready.categories, v.categories);
  const county = ready.counties.find((x) => x.id == v.county_id);
  const open = tips.filter(([key]) => !filled(key, v)).slice(0, 3);

  if (sent)
    return (
      <div className="lw">
        <div className="lw-stage is-sent">
          <ListingScene percent={100} done={[1, 1, 1, 1, 1]} />
        </div>
        <div className="lw-sent" ref={top} tabIndex={-1}>
          <h2>{sent.name} is on its way</h2>
          <p>
            We’ll check the details before the page goes live.{" "}
            {sent.receipt
              ? "To add photos and follow its status, create an account with " +
                sent.email +
                "."
              : "You can follow its status in My listings."}
          </p>
          {sent.receipt && (
            <label className="lw-receipt">
              Your receipt, in case you use another device
              <input
                readOnly
                value={sent.receipt}
                onFocus={(e) => e.target.select()}
              />
            </label>
          )}
          <div>
            {sent.receipt ? (
              <a className="btn" href="/register?listing=1">
                Create an account to manage it{" "}
                <ArrowRight size={17} aria-hidden="true" />
              </a>
            ) : (
              <a
                className="btn"
                href={"/account?listings=1&listing=" + sent.id}
              >
                Add your photos <ArrowRight size={17} aria-hidden="true" />
              </a>
            )}
            <a href="/campsites">Browse other camps</a>
          </div>
        </div>
      </div>
    );

  return (
    <div className="lw">
      <div className="lw-stage">
        <ListingScene percent={percent} done={done} />
        <div className="lw-score">
          <b>{percent}%</b>
          <span>
            {percent === 0
              ? "An open field"
              : percent < 35
                ? "Good start"
                : percent < 70
                  ? "Taking shape"
                  : percent < 100
                    ? "Nearly there"
                    : "Every detail in"}
          </span>
        </div>
        <p className="lw-cheer" role="status" data-show={Boolean(cheer)}>
          {cheer && (
            <>
              <Sparkles size={17} aria-hidden="true" /> {cheer}
            </>
          )}
        </p>
      </div>
      <ol className="lw-trail" aria-label="Listing steps">
        {steps.map((x, i) => (
          <li
            key={x.key}
            data-done={done[i] || undefined}
            aria-current={step === i ? "step" : undefined}
          >
            <button
              type="button"
              disabled={i > Math.max(step, reachable)}
              onClick={() => visit(i)}
            >
              <span>
                {done[i] ? <Check size={16} aria-label="Done" /> : i + 1}
              </span>
              <b>{x.label}</b>
            </button>
          </li>
        ))}
      </ol>

      {notice && (
        <div className="lw-welcome">
          <p>
            <b>Welcome back.</b> We kept {notice} just as you left it.
          </p>
          <button type="button" className="text-button" onClick={reset}>
            <RotateCcw size={15} aria-hidden="true" /> Start again
          </button>
        </div>
      )}

      <div className="lw-grid">
        <div className="lw-form">
          <form
            data-steps=""
            noValidate
            onSubmit={(e) => {
              e.preventDefault();
              if (step < 4) forward();
            }}
          >
            <div className="lw-intro" ref={top} tabIndex={-1}>
              <h2>{intros[step][0]}</h2>
              <p>{intros[step][1]}</p>
            </div>

            {step === 0 && (
              <>
                <Field id="name" label="Campsite name" error={errors.name} wide>
                  <input
                    {...bind("name")}
                    maxLength={120}
                    placeholder="e.g. Acacia Bend Camp"
                    className="lw-big"
                  />
                </Field>
                <Picks
                  id="categories"
                  title="What kind of camping is it?"
                  note="Pick every style that fits."
                  items={ready.categories}
                  chosen={v.categories}
                  toggle={toggle}
                  error={errors.categories}
                />
                <Field
                  id="summary"
                  label="Sum it up in a line"
                  hint="Shown on your card in search results."
                  count={(v.summary || "").length + "/300"}
                  error={errors.summary}
                  wide
                >
                  <textarea
                    {...bind("summary")}
                    maxLength={300}
                    rows={2}
                    placeholder="e.g. Shaded riverside pitches with hot showers, 2 hours from Nairobi"
                  />
                </Field>
                <Field
                  id="description"
                  label="Tell the full story"
                  optional
                  hint="What it looks like, where the tents go, what mornings are like."
                  wide
                >
                  <textarea
                    {...bind("description")}
                    maxLength={6000}
                    rows={5}
                  />
                </Field>
              </>
            )}

            {step === 1 && (
              <div className="lw-fields">
                <Field id="county_id" label="County" error={errors.county_id}>
                  <select
                    {...bind("county_id")}
                    onChange={(e) =>
                      change({ county_id: e.target.value, constituency_id: "" })
                    }
                  >
                    <option value="">Choose a county</option>
                    {ready.counties.map((x) => (
                      <option key={x.id} value={x.id}>
                        {x.name}
                      </option>
                    ))}
                  </select>
                </Field>
                <Field
                  id="constituency_id"
                  label="Constituency"
                  error={errors.constituency_id}
                >
                  <select {...bind("constituency_id")} disabled={!v.county_id}>
                    <option value="">
                      {v.county_id
                        ? "Choose a constituency"
                        : "Choose a county first"}
                    </option>
                    {ready.seats
                      .filter((x) => x.county_id == v.county_id)
                      .map((x) => (
                        <option key={x.id} value={x.id}>
                          {x.name}
                        </option>
                      ))}
                  </select>
                </Field>
                <Field id="town" label="Nearest town" optional>
                  <input {...bind("town")} placeholder="e.g. Naivasha" />
                </Field>
                <Field id="address" label="Road or landmark" optional>
                  <input
                    {...bind("address")}
                    placeholder="e.g. Moi South Lake Road"
                  />
                </Field>
                <Pin v={v} change={change} bind={bind} error={errors.pin} />
                <Field
                  id="directions"
                  label="Directions"
                  optional
                  hint="Where to turn, how good the road is, and if you need a 4x4."
                  wide
                >
                  <textarea {...bind("directions")} rows={3} />
                </Field>
              </div>
            )}

            {step === 2 && (
              <>
                <Picks
                  id="amenities"
                  title="What’s on site?"
                  items={ready.amenities}
                  chosen={v.amenities}
                  toggle={toggle}
                />
                <Picks
                  id="activities"
                  title="What can campers do?"
                  items={ready.activities}
                  chosen={v.activities}
                  toggle={toggle}
                />
                <div className="lw-fields">
                  <Field
                    id="price_amount"
                    label="Starting rate"
                    optional
                    error={errors.price_amount}
                  >
                    <span className="lw-rate">
                      <span>KSh</span>
                      <input
                        {...bind("price_amount")}
                        inputMode="numeric"
                        placeholder="1500"
                      />
                      <select
                        aria-label="Rate applies"
                        value={v.price_unit || "person"}
                        onChange={(e) => change({ price_unit: e.target.value })}
                      >
                        {units.map(([key, label]) => (
                          <option key={key} value={key}>
                            {label}
                          </option>
                        ))}
                      </select>
                    </span>
                  </Field>
                  <Field
                    id="max_guests"
                    label="Most guests you can host"
                    optional
                    error={errors.max_guests}
                  >
                    <input {...bind("max_guests")} inputMode="numeric" />
                  </Field>
                </div>
                <details className="lw-more">
                  <summary>Add house rules and times</summary>
                  <div className="lw-fields">
                    <Field id="check_in" label="Check-in" optional>
                      <input
                        {...bind("check_in")}
                        placeholder="e.g. From 12 pm"
                      />
                    </Field>
                    <Field id="check_out" label="Check-out" optional>
                      <input
                        {...bind("check_out")}
                        placeholder="e.g. By 10 am"
                      />
                    </Field>
                    <Field id="rules" label="House rules" optional wide>
                      <textarea {...bind("rules")} rows={3} />
                    </Field>
                    <Field
                      id="cancellation_policy"
                      label="Cancellations"
                      optional
                      wide
                    >
                      <textarea {...bind("cancellation_policy")} rows={2} />
                    </Field>
                  </div>
                </details>
              </>
            )}

            {step === 3 && (
              <div className="lw-fields">
                <Field
                  id="phone"
                  label="Phone for campers"
                  hint="Shown on your listing."
                  error={errors.phone}
                >
                  <input
                    {...bind("phone")}
                    type="tel"
                    autoComplete="tel"
                    placeholder="0712 345 678"
                  />
                </Field>
                <Field
                  id="whatsapp"
                  label="WhatsApp"
                  optional
                  hint="Leave blank if it’s the same number."
                  error={errors.whatsapp}
                >
                  <input {...bind("whatsapp")} type="tel" />
                </Field>
                <Field
                  id="public_email"
                  label="Email for campers"
                  optional
                  error={errors.public_email}
                >
                  <input {...bind("public_email")} type="email" />
                </Field>
                <Field
                  id="website"
                  label="Website"
                  optional
                  error={errors.website}
                >
                  <input
                    {...bind("website")}
                    inputMode="url"
                    placeholder="yourcamp.co.ke"
                  />
                </Field>
                <h3 className="lw-divider">
                  Behind the scenes
                  <small>For our review team. Not shown on your listing.</small>
                </h3>
                <Field
                  id="business_name"
                  label="Business or owner name"
                  error={errors.business_name}
                >
                  <input
                    {...bind("business_name")}
                    maxLength={120}
                    autoComplete="organization"
                  />
                </Field>
                <Field
                  id="business_email"
                  label="Private email"
                  optional
                  error={errors.business_email}
                >
                  <input {...bind("business_email")} type="email" />
                </Field>
              </div>
            )}

            {step === 4 && (
              <Review
                v={v}
                ready={ready}
                county={county}
                chosen={chosen}
                visit={visit}
              />
            )}

            {fail && (
              <p className="field-error lw-fail" role="alert">
                {fail}
              </p>
            )}
            <div className="lw-actions">
              {step > 0 && (
                <button
                  type="button"
                  className="btn is-quiet"
                  disabled={busy}
                  onClick={() => visit(step - 1)}
                >
                  <ArrowLeft size={17} aria-hidden="true" /> Back
                </button>
              )}
              {(step < 4 || user) && (
                <button
                  type="button"
                  className="text-button lw-later"
                  disabled={busy}
                  onClick={later}
                >
                  <Save size={16} aria-hidden="true" /> Save and finish later
                </button>
              )}
              {step < 4 ? (
                <button type="submit" className="btn" disabled={busy}>
                  {step === 3
                    ? "See it all together"
                    : "Next: " + steps[step + 1].label.toLowerCase()}
                  <ArrowRight size={17} aria-hidden="true" />
                </button>
              ) : (
                user && (
                  <button
                    type="button"
                    className="btn orange"
                    disabled={busy}
                    onClick={send}
                  >
                    {busy ? "Sending…" : "Send for review"}
                    <ArrowRight size={17} aria-hidden="true" />
                  </button>
                )
              )}
            </div>
          </form>
          {step === 4 && !user && (
            <div className="lw-ask">
              {guest && <GuestSend busy={busy} send={sendAsGuest} />}
              <SignIn
                start="up"
                title={
                  guest
                    ? "Or send it from an account"
                    : "One last thing: your free account"
                }
                returnTo="/host?apply=1"
                onDone={signedIn}
              />
            </div>
          )}
          {asking && step < 4 && (
            <div className="lw-ask">
              <p>
                <Check size={17} aria-hidden="true" /> Saved on this device.
                Come back to this page any time and carry on.
              </p>
              <SignIn
                start="up"
                title="Want it on your other devices too?"
                returnTo="/host?apply=1"
                onDone={signedIn}
              />
            </div>
          )}
        </div>

        <aside className="lw-side">
          <h2>How campers will see it</h2>
          <article className="lw-card">
            <div>
              <img
                src={
                  "/county-view-" + artwork({ categories: chosen }) + ".webp"
                }
                alt=""
                width="640"
                height="424"
              />
              <b>{chosen[0]?.name || "Camping"}</b>
              <small>Your photo goes here</small>
            </div>
            <h3>{v.name || "Your campsite"}</h3>
            <p>
              <MapPin size={15} aria-hidden="true" />
              {[v.town, county?.name].filter(Boolean).join(", ") ||
                "Somewhere in Kenya"}
            </p>
            {v.summary && <p>{v.summary}</p>}
            <strong>
              {rate(v)
                ? "KSh " +
                  rate(v).amount.toLocaleString("en-KE") +
                  " " +
                  units.find(([key]) => key === rate(v).unit)[1]
                : "Ask for rates"}
            </strong>
          </article>
          {open.length > 0 && (
            <div className="lw-tips">
              <h3>Make it stronger</h3>
              {open.map(([key, at, label]) => (
                <button
                  type="button"
                  key={key}
                  disabled={at > Math.max(step, reachable)}
                  onClick={() => visit(at)}
                >
                  <span aria-hidden="true" /> {label}
                </button>
              ))}
            </div>
          )}
          <p className="lw-status">
            {status === "account" ? (
              <>
                <Cloud size={16} aria-hidden="true" /> Saved to your account
              </>
            ) : status === "device" ? (
              <>
                <Smartphone size={16} aria-hidden="true" /> Saved on this device
              </>
            ) : status === "off" ? (
              "This browser is blocking saved drafts. Keep this page open."
            ) : (
              "Your answers save as you type."
            )}
          </p>
        </aside>
      </div>
    </div>
  );
}

function GuestSend({ busy, send }) {
  return (
    <form
      className="lw-guest"
      data-steps=""
      onSubmit={(e) => {
        e.preventDefault();
        send(new FormData(e.currentTarget).get("email").trim());
      }}
    >
      <h2>Send it now</h2>
      <p>
        No account needed. Tell us how to reach you when we have checked it.
      </p>
      <label htmlFor="lw-guest-email">Your private email</label>
      <div>
        <input
          id="lw-guest-email"
          type="email"
          name="email"
          required
          maxLength={254}
          autoComplete="email"
        />
        <button type="submit" className="btn orange" disabled={busy}>
          {busy ? "Sending…" : "Send for review"}
          <ArrowRight size={17} aria-hidden="true" />
        </button>
      </div>
    </form>
  );
}

function Pin({ v, change, bind, error }) {
  const [msg, say] = useState("");
  const set = pin(v);
  function locate() {
    if (!navigator.geolocation)
      return say("This browser can’t share a location. Type the numbers in.");
    say("Finding you…");
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        change({
          lat: coords.latitude.toFixed(6),
          lng: coords.longitude.toFixed(6),
        });
        say("");
      },
      () => say("We couldn’t get your location. Type the numbers in instead."),
      { enableHighAccuracy: true, timeout: 12000 },
    );
  }
  return (
    <fieldset className="lw-pin is-wide" data-set={Boolean(set) || undefined}>
      <legend>
        Map pin <i>Optional</i>
      </legend>
      <p className="lw-hint">
        At the camp now? Use your location. Or copy the numbers from Google
        Maps.
      </p>
      <div>
        <button type="button" className="btn is-quiet" onClick={locate}>
          <LocateFixed size={18} aria-hidden="true" /> I’m at the camp
        </button>
        <input
          {...bind("lat")}
          aria-label="Latitude"
          inputMode="text"
          placeholder="Latitude, e.g. -0.7170"
        />
        <input
          {...bind("lng")}
          aria-label="Longitude"
          inputMode="text"
          placeholder="Longitude, e.g. 36.4310"
        />
      </div>
      {error ? (
        <p className="field-error">{error}</p>
      ) : (
        <p className="lw-hint" role="status">
          {msg || (set ? "Pin set. Campers will get directions to you." : "")}
        </p>
      )}
    </fieldset>
  );
}

function Review({ v, ready, county, chosen, visit }) {
  const names = (list, ids = []) =>
    list
      .filter((x) => ids.includes(x.id))
      .map((x) => x.name)
      .join(", ");
  const seat = ready.seats.find((x) => x.id == v.constituency_id);
  const rows = [
    [0, "Your camp", [v.name, chosen.map((x) => x.name).join(", "), v.summary]],
    [
      1,
      "Location",
      [
        [v.town, seat?.name, county && county.name + " County"]
          .filter(Boolean)
          .join(", "),
        v.address,
        pin(v) ? "Map pin set" : "",
      ],
    ],
    [
      2,
      "The stay",
      [
        names(ready.amenities, v.amenities),
        names(ready.activities, v.activities),
        rate(v) &&
          "From KSh " +
            rate(v).amount.toLocaleString("en-KE") +
            " per " +
            rate(v).unit,
        v.max_guests && "Up to " + v.max_guests + " guests",
      ],
    ],
    [3, "Contact", [v.phone, v.whatsapp, v.public_email, v.website]],
  ];
  return (
    <div className="lw-review">
      {rows.map(([at, title, lines]) => (
        <section key={title}>
          <div>
            <h3>{title}</h3>
            {lines.filter(Boolean).map((line, i) => (
              <p key={i}>
                {at === 3 && i === 0 && <Phone size={15} aria-hidden="true" />}
                {line}
              </p>
            ))}
            {!lines.some(Boolean) && <p>Nothing added yet.</p>}
          </div>
          <button
            type="button"
            className="text-button"
            onClick={() => visit(at)}
            aria-label={"Edit " + title.toLowerCase()}
          >
            Edit
          </button>
        </section>
      ))}
    </div>
  );
}
