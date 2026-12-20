"use client";
import { BadgeCheck } from "lucide-react";
import { Media } from "./members";
import ListingFee from "./listing-fee";
import { useState, useEffect, useRef } from "react";
import { db, read, today } from "../lib/data";
import { nights, monthDates } from "../lib/calendar";
import { Editor, Relations, schema } from "./admin";
const tables = {
  Accommodation: [
    "accommodation_types",
    "campsite_id name capacity units tent_provided description",
  ],
  Photos: schema.Photos,
  Prices: [
    "campsite_prices",
    "campsite_id accommodation_type_id label amount audience guest unit notes",
  ],
  Availability: ["availability"],
  Inquiries: ["inquiries"],
  Reviews: ["reviews"],
  Verification: ["verification_requests"],
};
const tabs = ["Listing", ...Object.keys(tables), "Performance"];
async function locations() {
  const [counties, seats] = await Promise.all(
    ["counties", "constituencies"].map((t) =>
      read(
        db
          .from(t)
          .select(t === "counties" ? "id,name" : "id,name,county_id")
          .order("name"),
      ),
    ),
  );
  return { counties, seats };
}
function Register({ user, camp = {}, loc, run }) {
  const draftKey = "ck-listing-draft:" + user.id;
  const [step, next] = useState(0),
    [v, update] = useState(() => {
      if (camp.id || typeof window === "undefined") return camp;
      try {
        return JSON.parse(window.sessionStorage.getItem(draftKey)) || camp;
      } catch {
        return camp;
      }
    }),
    [profile, setProfile] = useState(null);
  useEffect(() => {
    read(
      db
        .from("campsite_owners")
        .select("business_name,business_phone,business_email")
        .eq("user_id", user.id)
        .maybeSingle(),
    )
      .then((r) => setProfile(r || {}))
      .catch((e) => setProfile({ error: e.message }));
  }, [user.id]);
  if (!profile || profile.error)
    return <p>{profile?.error || "Loading business details…"}</p>;
  const pages = [
    ["Business", "business_name business_phone business_email"],
    ["Location", "name county_id constituency_id town address lat lng"],
    [
      "Camp details",
      "phone whatsapp public_email website max_guests summary description directions rules cancellation_policy",
    ],
    ["Review", ""],
  ];
  const values = { ...profile, ...v };
  function submit(e) {
    e.preventDefault();
    if (step < 3) return next(step + 1);
    const pick = (keys) =>
      Object.fromEntries(keys.split(" ").map((k) => [k, values[k] || null]));
    run(async () => {
      const details = pick(pages[1][1] + " " + pages[2][1]);
      const business = pick(pages[0][1]);
      if (!camp.id) await read(db.rpc("become_owner"));
      await read(
        db
          .from("campsite_owners")
          .upsert({ ...business, user_id: user.id }, { onConflict: "user_id" }),
      );
      if (camp.id)
        await read(
          db
            .from("campsites")
            .update(details)
            .eq("id", camp.id)
            .eq("owner_id", user.id)
            .eq("updated_at", camp.updated_at)
            .select()
            .single(),
        );
      else
        await read(
          db
            .from("campsites")
            .insert({
              ...details,
              owner_id: user.id,
              slug: "",
              status: "pending",
            })
            .select()
            .single(),
        );
      if (!camp.id) {
        try {
          window.sessionStorage.removeItem(draftKey);
        } catch {}
      }
      location.assign(new URL("/account?listings=1", location.origin).href);
    });
  }
  return (
    <form className="host-register" onSubmit={submit}>
      <ol className="host-steps" aria-label="Listing steps">
        {pages.map(([label], index) => (
          <li key={label} aria-current={step === index ? "step" : undefined}>
            <span>{index + 1}</span> {label}
          </li>
        ))}
      </ol>
      <h3>{step === 3 ? "Preview your listing" : pages[step][0]}</h3>
      <p>
        {
          [
            "Your business details are shared across your listings. Your business email is private.",
            "Choose the county and constituency where campers can find you.",
            "Your campsite phone, WhatsApp and public email appear on the listing.",
            camp.id
              ? "Check the details before saving."
              : "Check the details before sending your listing for review.",
          ][step]
        }
      </p>
      {step === 3 && (
        <div className="host-preview">
          <strong>{values.name}</strong>
          <span>
            {[
              values.town,
              loc.counties.find((county) => county.id == values.county_id)
                ?.name,
            ]
              .filter(Boolean)
              .join(", ")}
          </span>
          <p>{values.summary}</p>
        </div>
      )}
      <div className="fields">
        {step === 3
          ? pages
              .slice(0, 3)
              .flatMap(([, fields]) => fields.split(" "))
              .filter((k) => values[k])
              .map((k) => (
                <div key={k}>
                  <small>{k.replaceAll("_", " ")}</small>
                  {(k === "county_id"
                    ? loc.counties
                    : k === "constituency_id"
                      ? loc.seats
                      : []
                  ).find((x) => x.id == values[k])?.name || values[k]}
                </div>
              ))
          : pages[step][1].split(" ").map((k) => {
              const props = {
                name: k,
                value: values[k] ?? "",
                required: [
                  "business_name",
                  "business_phone",
                  "name",
                  "phone",
                  "county_id",
                  "constituency_id",
                  "summary",
                ].includes(k),
                onChange: (e) => {
                  const change = {
                    ...v,
                    [k]: e.target.value,
                    ...(k === "county_id" ? { constituency_id: "" } : {}),
                  };
                  update(change);
                  if (!camp.id) {
                    try {
                      window.sessionStorage.setItem(
                        draftKey,
                        JSON.stringify(change),
                      );
                    } catch {}
                  }
                },
              };
              return (
                <label key={k}>
                  {{
                    name: "Campsite name",
                    public_email: "Public email",
                    lat: "Latitude",
                    lng: "Longitude",
                    max_guests: "Maximum guests",
                    whatsapp: "WhatsApp number",
                  }[k] ||
                    k.charAt(0).toUpperCase() +
                      k.slice(1).replace("_id", "").replaceAll("_", " ")}{" "}
                  {props.required ? "*" : ""}
                  {k.endsWith("_id") ? (
                    <select
                      {...props}
                      disabled={k === "constituency_id" && !values.county_id}
                    >
                      <option value="">
                        {k === "constituency_id" && !values.county_id
                          ? "Choose a county first"
                          : "Choose…"}
                      </option>
                      {(k === "county_id"
                        ? loc.counties
                        : loc.seats.filter(
                            (x) => x.county_id == values.county_id,
                          )
                      ).map((r) => (
                        <option value={r.id} key={r.id}>
                          {r.name}
                        </option>
                      ))}
                    </select>
                  ) : [
                      "description",
                      "directions",
                      "summary",
                      "rules",
                      "cancellation_policy",
                    ].includes(k) ? (
                    <textarea
                      {...props}
                      maxLength={k === "summary" ? 300 : 6000}
                    />
                  ) : (
                    <input
                      {...props}
                      minLength={k === "name" ? 3 : undefined}
                      type={
                        ["business_email", "public_email"].includes(k)
                          ? "email"
                          : k === "website"
                            ? "url"
                            : ["lat", "lng", "max_guests"].includes(k)
                              ? "number"
                              : "text"
                      }
                      step={k === "max_guests" ? 1 : "any"}
                    />
                  )}
                </label>
              );
            })}
      </div>
      <div className="host-step-actions">
        {step > 0 && (
          <button type="button" onClick={() => next(step - 1)}>
            Back
          </button>
        )}
        {step < 3 ? (
          <button
            key={step}
            type="submit"
            className="primary"
            onClick={(event) => {
              event.preventDefault();
              if (event.currentTarget.form.reportValidity()) next(step + 1);
            }}
          >
            {step === 2 ? "Preview listing" : "Continue"}
          </button>
        ) : (
          <button type="submit" key="save" className="primary">
            {camp.id ? "Save changes" : "Submit for approval"}
          </button>
        )}
      </div>
    </form>
  );
}
export default function Owner({ user, owned, registering, search }) {
  const [id, pick] = useState(
      () =>
        owned.find(
          (c) =>
            c.id === new URLSearchParams(window.location.search).get("listing"),
        )?.id ||
        owned[0]?.id ||
        "",
    ),
    [tab, go] = useState("Listing"),
    [data, set] = useState(null),
    [err, say] = useState(""),
    [busy, wait] = useState(false),
    [counter, refresh] = useState(0),
    [row, edit] = useState(null);
  const saving = useRef(false);
  const campId = registering ? "" : id;
  useEffect(() => {
    let current = true;
    async function load() {
      if (!campId) return { loc: await locations() };
      const camp = await read(
        db
          .from("campsites")
          .select("*")
          .eq("owner_id", user.id)
          .eq("id", campId)
          .single(),
      );
      if (tab === "Listing") {
        const [loc, activities, amenities, categories] = await Promise.all([
          locations(),
          ...["activities", "amenities", "camping_categories"].map((t) =>
            read(db.from(t).select("id,name").order("name")),
          ),
        ]);
        return { camp, loc, activities, amenities, categories };
      }
      if (tab === "Performance")
        return {
          camp,
          stats: await read(
            db.rpc("owner_stats", {
              cid: campId,
              d1: new Date(Date.parse(today()) - 29 * 86400000)
                .toISOString()
                .slice(0, 10),
              d2: today(),
            }),
          ),
        };
      let req = db
        .from(tables[tab][0])
        .select(tab === "Reviews" ? "*,review_responses(body)" : "*")
        .eq("campsite_id", id);
      if (tab === "Reviews") req = req.eq("status", "approved");
      if (tab === "Availability") req = req.gte("day", today()).order("day");
      const rows = await read(req);
      return {
        rows,
        camp,
        campsites: [camp],
        accommodation_types:
          tab === "Prices"
            ? await read(
                db
                  .from("accommodation_types")
                  .select("id,name")
                  .eq("campsite_id", id),
              )
            : [],
      };
    }
    load()
      .then((d) => {
        if (current) set(d);
      })
      .catch((e) => {
        if (current) say(e.message);
      });
    return () => {
      current = false;
    };
  }, [campId, id, tab, user.id, counter]);
  function reset() {
    set(null);
    edit(null);
    say("");
  }
  async function run(fn) {
    if (saving.current) return;
    saving.current = true;
    wait(true);
    say("");
    try {
      await fn();
      reset();
      say("Saved.");
      refresh((x) => x + 1);
    } catch (e) {
      say(e.message);
    } finally {
      saving.current = false;
      wait(false);
    }
  }
  const camp = data?.camp,
    rows = data?.rows || [],
    config = tables[tab];
  return (
    <fieldset disabled={busy} className="management">
      {!registering && owned.length > 0 && (
        <>
          <select
            aria-label="Choose campsite"
            value={id}
            onChange={(e) => {
              reset();
              pick(e.target.value);
            }}
          >
            {owned
              .filter(
                (c) =>
                  c.id === id ||
                  c.name.toLowerCase().includes(search.toLowerCase()),
              )
              .map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} · {c.status}
                </option>
              ))}
          </select>
          <div className="switches">
            {tabs.map((t) => (
              <button
                key={t}
                aria-pressed={t === tab}
                onClick={() => {
                  if (tab !== t) {
                    reset();
                    go(t);
                  }
                }}
              >
                {t}
              </button>
            ))}
          </div>
        </>
      )}
      <p role="status">{busy ? "Saving…" : err || (!data ? "Loading…" : "")}</p>
      {data &&
        (!campId ? (
          registering ? (
            <Register user={user} loc={data.loc} run={run} />
          ) : (
            <p>Add your first campsite to manage availability and prices.</p>
          )
        ) : tab === "Listing" ? (
          <>
            <h3>
              {camp.name} · {camp.status}{" "}
              {camp.verified && (
                <span className="verified">
                  <BadgeCheck size={16} aria-hidden="true" /> Verified owner
                </span>
              )}
            </h3>
            <p>{camp.rejection_reason}</p>
            <Media key={camp.id} id={camp.id} />
            <a href="/pricing">View listing plans</a>
            <ListingFee key={camp.id + camp.status} camp={camp.id} />
            {camp.status === "published" && (
              <a href={"/campsites/" + camp.slug}>View public page →</a>
            )}
            {["draft", "rejected", "archived"].includes(camp.status) && (
              <button
                onClick={() =>
                  run(() =>
                    read(
                      db
                        .from("campsites")
                        .update({
                          status:
                            camp.status === "archived" ? "draft" : "pending",
                        })
                        .eq("id", id)
                        .select()
                        .single(),
                    ),
                  )
                }
              >
                {camp.status === "archived"
                  ? "Restore draft"
                  : "Submit for review"}
              </button>
            )}
            {camp.status !== "suspended" && (
              <>
                <details>
                  <summary>Edit listing and business details</summary>
                  <Register user={user} camp={camp} loc={data.loc} run={run} />
                </details>
                <Relations
                  id={id}
                  items={data.categories}
                  kind="categories"
                  field="category_id"
                />
                <Relations
                  id={id}
                  items={data.amenities}
                  kind="amenities"
                  field="amenity_id"
                />
                <Relations
                  id={id}
                  items={data.activities}
                  kind="activities"
                  field="activity_id"
                />
              </>
            )}
          </>
        ) : tab === "Performance" ? (
          <>
            <h3>Last 30 days · Nairobi time</h3>
            <div className="facts">
              {[
                "views",
                "visitors",
                "bookings",
                "accepted",
                "whatsapp",
                "phone",
                "website",
              ].map((k) => (
                <div key={k}>
                  {k}
                  <strong>{data.stats[k]}</strong>
                </div>
              ))}
            </div>
            <p>
              All time · {data.stats.saves} saves · {data.stats.reviews} reviews
              · {data.stats.rating ?? "Unrated"}
            </p>
          </>
        ) : tab === "Availability" ? (
          <Calendar {...{ id, rows, run }} />
        ) : config[1] ? (
          row ? (
            <Editor
              section={tab}
              user={user}
              table={config[0]}
              fields={config[1]}
              data={data}
              row={row}
              run={run}
              close={() => edit(null)}
            />
          ) : (
            <>
              <button
                className="primary"
                onClick={() => edit({ campsite_id: id })}
              >
                + Add{" "}
                {tab === "Photos"
                  ? "photo"
                  : tab === "Prices"
                    ? "rate"
                    : "accommodation"}
              </button>
              {rows.map((r) => (
                <div className="entry" key={r.id}>
                  {r.url && (
                    <img
                      loading="lazy"
                      decoding="async"
                      width="160"
                      src={r.url}
                      alt={r.alt}
                    />
                  )}
                  <strong>{r.name || r.alt || r.label}</strong> {r.currency}{" "}
                  {r.amount} {r.audience} {r.unit}{" "}
                  <button onClick={() => edit(r)}>Edit</button>
                  <button
                    onClick={() =>
                      confirm(
                        "Remove this record? Linked accommodation rates will also be removed.",
                      ) &&
                      run(() =>
                        read(
                          db
                            .from(config[0])
                            .delete()
                            .match({ id: r.id, campsite_id: id })
                            .select()
                            .single(),
                        ),
                      )
                    }
                  >
                    Remove
                  </button>
                </div>
              ))}
            </>
          )
        ) : (
          <>
            {!rows.length && <p>No {tab.toLowerCase()} yet.</p>}
            {rows.map((r) => (
              <div className="entry" key={r.id}>
                <strong>
                  {r.name || r.business_name || r.rating + " / 5"}
                </strong>
                <p>{r.message || r.body || r.admin_note}</p>
                {tab === "Inquiries" ? (
                  <>
                    {r.email && <a href={"mailto:" + r.email}>Email guest</a>}{" "}
                    {r.phone && <a href={"tel:" + r.phone}>Call guest</a>}
                    <select
                      aria-label="Inquiry status"
                      value={r.status}
                      onChange={(e) =>
                        run(() =>
                          read(
                            db
                              .from("inquiries")
                              .update({ status: e.target.value })
                              .eq("id", r.id)
                              .select()
                              .single(),
                          ),
                        )
                      }
                    >
                      {["new", "read", "replied", "closed"].map((s) => (
                        <option key={s}>{s}</option>
                      ))}
                    </select>
                  </>
                ) : tab === "Reviews" ? (
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      const body = e.currentTarget.reply.value;
                      run(() =>
                        read(
                          db
                            .from("review_responses")
                            .upsert(
                              { review_id: r.id, responder_id: user.id, body },
                              { onConflict: "review_id" },
                            ),
                        ),
                      );
                    }}
                  >
                    <textarea
                      name="reply"
                      aria-label="Public response"
                      defaultValue={r.review_responses?.body}
                      required
                      minLength={2}
                      maxLength={1500}
                    />
                    <button>Publish reply</button>
                  </form>
                ) : (
                  r.status
                )}
              </div>
            ))}
            {tab === "Verification" &&
              !camp.verified &&
              !rows.some((r) => r.status === "pending") && (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    const values = Object.fromEntries(
                      new FormData(e.currentTarget),
                    );
                    run(async () => {
                      const { document, ...details } = values;
                      let path = null;
                      if (document?.size) {
                        if (
                          !["application/pdf", "image/webp"].includes(
                            document.type,
                          ) ||
                          document.size > 5242880
                        )
                          throw Error("Choose a PDF or WebP under 5 MB.");
                        path =
                          user.id +
                          "/verification/" +
                          crypto.randomUUID() +
                          (document.type === "application/pdf"
                            ? ".pdf"
                            : ".webp");
                        await read(
                          db.storage.from("documents").upload(path, document),
                        );
                      }
                      try {
                        await read(
                          db.from("verification_requests").insert({
                            ...details,
                            document_path: path,
                            campsite_id: id,
                            user_id: user.id,
                          }),
                        );
                      } catch (err) {
                        if (path)
                          await db.storage.from("documents").remove([path]);
                        throw err;
                      }
                    });
                  }}
                >
                  <label>
                    Business name
                    <input name="business_name" required />
                  </label>
                  <label>
                    Registration number
                    <input name="registration_number" />
                  </label>
                  <label>
                    How can we confirm your ownership?
                    <textarea name="details" minLength={10} required />
                  </label>
                  <label>
                    Private proof of ownership · optional PDF or WebP, up to 5
                    MB
                    <input name="document" type="file" accept=".pdf,.webp" />
                    <small>
                      Use a business registration or ownership document. Redact
                      unrelated personal information. Only you and
                      administrators can access this file.
                    </small>
                  </label>
                  <button className="primary">Request verification</button>
                </form>
              )}
          </>
        ))}
    </fieldset>
  );
}
function Calendar({ rows, id, run }) {
  const [first, start] = useState(today()),
    [last, end] = useState(today()),
    [month, view] = useState(today().slice(0, 7));
  const dates = monthDates(month);
  return (
    <>
      <div className="line">
        <h3>Nightly availability</h3>
        <input
          aria-label="Month"
          type="month"
          value={month}
          min={today().slice(0, 7)}
          onChange={(e) => {
            const m = e.target.value;
            if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(m) || m < today().slice(0, 7))
              return;
            view(m);
            const d = m === today().slice(0, 7) ? today() : m + "-01";
            start(d);
            end(d);
          }}
        />
      </div>
      <p>Green · Available　 Grey · Blocked　 Grey · Unconfirmed</p>
      <div className="calendar">
        {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((d) => (
          <b key={d}>{d}</b>
        ))}
        {dates.map((date, i) => {
          const status =
            rows.find((r) => r.day === date)?.status || "unconfirmed";
          return (
            <button
              key={date}
              type="button"
              style={
                i === 0
                  ? {
                      gridColumnStart:
                        ((new Date(date).getUTCDay() + 6) % 7) + 1,
                    }
                  : undefined
              }
              className={status}
              aria-pressed={date >= first && date <= last}
              aria-label={date + " " + status}
              disabled={date < today()}
              onClick={() => {
                start(date);
                end(date);
              }}
            >
              {date.slice(-2)}
            </button>
          );
        })}
      </div>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          const status = e.currentTarget.status.value;
          run(() => {
            const days = nights(first, last);
            return read(
              status === "clear"
                ? db
                    .from("availability")
                    .delete()
                    .eq("campsite_id", id)
                    .gte("day", first)
                    .lte("day", last)
                : db.from("availability").upsert(
                    days.map((day) => ({ day, status, campsite_id: id })),
                    { onConflict: "campsite_id,day" },
                  ),
            );
          });
        }}
      >
        <div className="fields">
          <label>
            First night
            <input
              type="date"
              required
              min={today()}
              value={first}
              onChange={(e) => start(e.target.value)}
            />
          </label>
          <label>
            Last night included
            <input
              type="date"
              required
              min={first}
              value={last}
              onChange={(e) => end(e.target.value)}
            />
          </label>
          <label>
            Status
            <select name="status">
              <option value="available">Available</option>
              <option value="blocked">Blocked</option>
              <option value="clear">Unconfirmed</option>
            </select>
          </label>
        </div>
        <button className="primary">Update nights</button>
      </form>
    </>
  );
}
