"use client";
import { useState, useEffect } from "react";
import { db, read, today } from "../lib/data";
import { photo } from "../lib/upload";
import { ksh, orderPath, payments, statusName } from "../lib/shop";
import { DateField } from "./date-field";
import { planDates, itinerary } from "../lib/planner";
import {
  MapPin,
  Route,
  ShoppingBag,
  Camera,
  UserRound,
  History,
  LockKeyhole,
} from "lucide-react";
export const camperLinks = [
  ["Trip planner", Route],
  ["Recently viewed", History],
  ["My reviews", Camera],
  ["Shop orders", ShoppingBag],

  ["My profile", UserRound],
  ["Privacy & account", LockKeyhole],
];
const camp = "campsites(id,name,slug,town)";
async function load(tab, id) {
  const mine = (table, columns = "*") =>
    db.from(table).select(columns).eq("user_id", id);
  switch (tab) {
    case "Trip planner": {
      const [trips, places] = await Promise.all([
        read(
          mine("trips", "*,trip_campsites(*," + camp + ")").order(
            "created_at",
            { ascending: false },
          ),
        ),
        read(
          db
            .from("campsites")
            .select("id,name,slug,town")
            .eq("status", "published")
            .order("name"),
        ),
      ]);
      return { trips, places };
    }
    case "Recently viewed":
      return read(
        mine("recently_viewed", "viewed_at,campsite_id," + camp).order(
          "viewed_at",
          { ascending: false },
        ),
      );
    case "My reviews":
      return read(
        mine(
          "reviews",
          "*," + camp + ",review_images(id,url),review_responses(body)",
        ).order("created_at", { ascending: false }),
      );
    case "Shop orders":
      return read(
        mine(
          "shop_orders",
          "id,reference,token,status,payment,method,pickup,total,created_at,shop_order_items(name,qty)",
        ).order("created_at", { ascending: false }),
      ).catch((e) => {
        if (["42P01", "PGRST205"].includes(e.code)) return [];
        throw e;
      });
    case "My profile":
      return read(db.from("profiles").select("*").eq("id", id).single());
    case "Privacy & account":
      return read(mine("profile_private").single());
  }
}
function Upload() {
  return (
    <label>
      Public photo · JPEG, PNG or WebP
      <input
        type="file"
        name="image"
        accept="image/webp,image/jpeg,image/png"
      />
      <small>
        Anyone with the link can see it. Only add photos you are allowed to
        share.
      </small>
    </label>
  );
}
const values = (e) => Object.fromEntries(new FormData(e.currentTarget));
export default function Camper({ tab, user, q, saved, updateProfile }) {
  const [data, set] = useState(null),
    [msg, say] = useState(""),
    [busy, wait] = useState(false),
    [version, bump] = useState(0);
  const id = user.id;
  useEffect(() => {
    let live = true;
    load(tab, id)
      .then((d) => {
        if (live) set(d);
      })
      .catch((e) => {
        if (live) say(e.message);
      });
    return () => {
      live = false;
    };
  }, [tab, id, version]);
  async function run(job, success = "Saved.") {
    wait(true);
    say("");
    try {
      await job();
      say(success);
      bump((v) => v + 1);
    } catch (e) {
      say(e.message);
    } finally {
      wait(false);
    }
  }
  const matches = (...parts) =>
    parts.join(" ").toLowerCase().includes(q.toLowerCase().trim());
  if (!data) return <p>{msg || "Loading…"}</p>;
  return (
    <fieldset className="management camper" disabled={busy}>
      <p role="status">{busy ? "Saving…" : msg}</p>
      {tab === "Trip planner" ? (
        <Planner {...{ data, run, id, matches, saved }} />
      ) : tab === "Shop orders" ? (
        <>
          <a href="/shop">Go to the gear shop →</a>
          {!data.length && <p>You have not ordered anything yet.</p>}
          {data
            .filter((o) => matches(o.reference, statusName(o)))
            .map((o) => (
              <article key={o.id} className="entry">
                <a href={orderPath(o)}>{o.reference} →</a>
                <strong>
                  {o.shop_order_items
                    .map((x) => x.qty + " × " + x.name)
                    .join(", ")}
                </strong>
                <small>
                  {ksh(o.total)} · {statusName(o)} · {payments[o.payment]}
                </small>
              </article>
            ))}
        </>
      ) : tab === "My profile" ? (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const { image, remove, ...v } = values(e);
            run(async () => {
              const avatar_url =
                (await photo(image, id)) || (remove ? null : data.avatar_url);
              const result = await read(
                db
                  .from("profiles")
                  .update({ ...v, avatar_url, is_public: false })
                  .eq("id", id)
                  .select()
                  .single(),
              );
              updateProfile(result);
            });
          }}
        >
          {data.avatar_url && (
            <>
              <img
                className="portrait"
                src={data.avatar_url}
                alt="Current avatar"
              />
              <label>
                <input type="checkbox" name="remove" />
                Remove my photo
              </label>
            </>
          )}
          <div className="fields">
            {["display_name", "username", "home_town", "bio"].map((k) => (
              <label key={k}>
                {k.replaceAll("_", " ")}
                {k === "bio" ? (
                  <textarea maxLength={500} name={k} defaultValue={data[k]} />
                ) : (
                  <input
                    name={k}
                    defaultValue={data[k]}
                    maxLength={k === "username" ? 40 : 80}
                    required={k !== "home_town"}
                    pattern={k === "username" ? "[a-z0-9\\-]{3,40}" : undefined}
                  />
                )}
              </label>
            ))}
          </div>
          <Upload />
          <button className="primary">Save profile</button>
        </form>
      ) : tab === "Privacy & account" ? (
        <>
          <p>Signed in as {user.email}</p>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const v = values(e);
              run(() =>
                read(
                  db
                    .from("profile_private")
                    .update({
                      phone: v.phone || null,
                      email_notifications: !!v.email_notifications,
                      marketing_opt_in: !!v.marketing_opt_in,
                    })
                    .eq("user_id", id)
                    .select()
                    .single(),
                ),
              );
            }}
          >
            <label>
              Private phone number
              <input name="phone" type="tel" defaultValue={data.phone} />
            </label>
            <label>
              <input
                type="checkbox"
                name="email_notifications"
                defaultChecked={data.email_notifications}
              />
              Which emails do you want?
            </label>
            <label>
              <input
                type="checkbox"
                name="marketing_opt_in"
                defaultChecked={data.marketing_opt_in}
              />
              Send me offers and news
            </label>
            <button className="primary">Save my choices</button>
          </form>
          <label>
            <input
              type="checkbox"
              defaultChecked={localStorage.getItem("camp-privacy") === "off"}
              onChange={(e) =>
                localStorage.setItem(
                  "camp-privacy",
                  e.target.checked ? "off" : "on",
                )
              }
            />
            Stop counting my visits and saving my history on this browser
          </label>
          <button
            onClick={() =>
              run(async () => {
                const { error } = await db.auth.resetPasswordForEmail(
                  user.email,
                  { redirectTo: location.origin + "/reset" },
                );
                if (error) throw error;
              }, "Check your email for the reset link.")
            }
          >
            Email me a link to change my password
          </button>
          <button
            onClick={() =>
              run(async () => {
                const d = await read(db.rpc("export_my_data"));
                const a = document.createElement("a");
                a.href = URL.createObjectURL(
                  new Blob([JSON.stringify(d, null, 2)], {
                    type: "application/json",
                  }),
                );
                a.download = "campsites-in-kenya-account.json";
                a.click();
                setTimeout(() => URL.revokeObjectURL(a.href), 2000);
              }, "Your data is ready.")
            }
          >
            Download my data
          </button>
          <details>
            <summary>Delete my account</summary>
            <p>
              Download your data first. This deletes your account and your
              photos for good. We may keep shared listings, money records we
              must keep, and bookings without your name. To pass a listing to
              someone else, email campsitesinkenya@gmail.com first.
            </p>
            <button
              type="button"
              onClick={() => {
                if (
                  prompt("Type DELETE to remove your account for good") !==
                  "DELETE"
                )
                  return;
                run(async () => {
                  const roles = await read(
                    db.from("user_roles").select("role").eq("user_id", user.id),
                  );
                  if (roles.some((r) => r.role === "super_admin"))
                    throw Error(
                      "Make someone else super admin before you delete your account.",
                    );
                  for (const bucket of ["documents", "photos"]) {
                    const store = db.storage.from(bucket);
                    for (;;) {
                      const files = await read(
                        store.list(user.id, { limit: 100 }),
                      );
                      if (!files.length) break;
                      const removed = await read(
                        store.remove(files.map((f) => user.id + "/" + f.name)),
                      );
                      if (!removed?.length)
                        throw Error(
                          "We could not remove your photos. Please email us.",
                        );
                    }
                  }
                  await read(
                    db.rpc("delete_my_account", { confirm: "DELETE" }),
                  );
                  await db.auth.signOut({ scope: "local" });
                  sessionStorage.clear();
                  location.replace("/");
                }, "Account deleted.");
              }}
            >
              Delete my account for good
            </button>
          </details>
        </>
      ) : (
        <>
          {tab === "Recently viewed" && data.length > 0 && (
            <button
              onClick={() =>
                confirm("Clear the list of camps you have looked at?") &&
                run(() =>
                  read(db.from("recently_viewed").delete().eq("user_id", id)),
                )
              }
            >
              Clear history
            </button>
          )}
          {tab === "My reviews" && (
            <a href="/campsites">Choose a campsite to review →</a>
          )}
          {!data.length && <p>No entries yet.</p>}
          {data
            .filter((r) =>
              matches(r.title, r.body, r.campsites?.name, r.status),
            )
            .map((r) => (
              <article key={r.id || r.campsite_id} className="entry">
                {r.campsites && (
                  <a href={"/campsites/" + r.campsites.slug}>
                    {r.campsites.name} →
                  </a>
                )}
                <small>
                  {new Date(r.viewed_at || r.created_at).toLocaleDateString(
                    "en-KE",
                    { timeZone: "Africa/Nairobi" },
                  )}{" "}
                  · {r.status || r.campsites?.town}
                </small>
                {tab !== "Recently viewed" && (
                  <>
                    <strong>
                      {r.title} {r.rating && r.rating + "/5"}
                    </strong>
                    <p>{r.body}</p>
                    {r.review_responses && (
                      <p>Host reply · {r.review_responses.body}</p>
                    )}
                    {r.review_images?.map((x) => (
                      <img
                        loading="lazy"
                        decoding="async"
                        key={x.id}
                        width="140"
                        src={x.url}
                        alt="Camper photo"
                      />
                    ))}
                    <details>
                      <summary>Edit review</summary>
                      <form
                        onSubmit={(e) => {
                          e.preventDefault();
                          const { image, ...v } = values(e);
                          run(async () => {
                            const url = await photo(image, id);
                            await read(
                              db
                                .from("reviews")
                                .update(v)
                                .match({ id: r.id, user_id: id })
                                .select()
                                .single(),
                            );
                            if (url)
                              await read(
                                db
                                  .from("review_images")
                                  .insert({ review_id: r.id, url }),
                              );
                          }, "Thank you. We will check your review and then show it.");
                        }}
                      >
                        {r.rating ? (
                          <>
                            <label>
                              Rating
                              <input
                                type="number"
                                min={1}
                                max={5}
                                name="rating"
                                required
                                defaultValue={r.rating}
                              />
                            </label>
                            <Upload />
                          </>
                        ) : (
                          <label>
                            Title
                            <input name="title" defaultValue={r.title} />
                          </label>
                        )}
                        <textarea
                          name="body"
                          aria-label="Text"
                          required
                          minLength={20}
                          maxLength={3000}
                          defaultValue={r.body}
                        />
                        <button className="primary">Save changes</button>
                      </form>
                    </details>
                    <button
                      onClick={() =>
                        confirm("Delete this entry?") &&
                        run(() =>
                          read(
                            db
                              .from("reviews")
                              .delete()
                              .match({ id: r.id, user_id: id })
                              .select()
                              .single(),
                          ),
                        )
                      }
                    >
                      Delete
                    </button>
                  </>
                )}
              </article>
            ))}
        </>
      )}
    </fieldset>
  );
}
function Planner({ data, run, id, matches, saved }) {
  const [selected, choose] = useState(""),
    [copied, copy] = useState("");
  const trips = data.trips.filter((t) =>
    matches(t.name, t.notes, ...t.trip_campsites.map((s) => s.campsites?.name)),
  );
  const trip = trips.find((t) => t.id === selected) || trips[0];
  const stops = itinerary(trip?.trip_campsites || []);
  const remaining = data.places.filter(
    (c) => !stops.some((s) => s.campsite_id === c.id),
  );
  const starred = new Set(saved.map((s) => s.campsites?.id));
  function save(e, t) {
    e.preventDefault();
    const f = e.currentTarget,
      v = values(e);
    run(async () => {
      const payload = { ...v, ...planDates(v.start_date, v.end_date) };
      const trips = db.from("trips");
      const result = await read(
        (t
          ? trips.update(payload).match({ id: t.id, user_id: id })
          : trips.insert({ ...payload, user_id: id })
        )
          .select()
          .single(),
      );
      choose(result.id);
      if (!t) f.reset();
      f.closest("details").open = false;
    });
  }
  function form(t) {
    return (
      <form onSubmit={(e) => save(e, t)}>
        <div className="fields">
          <label>
            Trip name
            <input
              name="name"
              minLength={2}
              maxLength={100}
              defaultValue={t?.name}
              required
            />
          </label>
          <DateField
            name="start_date"
            label="Start date"
            defaultValue={t?.start_date}
          />
          <DateField
            name="end_date"
            label="Return date"
            defaultValue={t?.end_date}
          />
          <label>
            Trip notes
            <textarea name="notes" maxLength={3000} defaultValue={t?.notes} />
          </label>
        </div>
        <button className="primary">
          {t ? "Save trip" : "Create private trip"}
        </button>
      </form>
    );
  }
  const link = trip ? location.origin + "/trips/" + trip.share_token : "";
  return (
    <>
      <details open={!data.trips.length}>
        <summary>+ Plan a trip</summary>
        {form()}
      </details>
      {trip ? (
        <div key={trip.id}>
          <div className="switches">
            {trips.map((t) => (
              <button
                aria-pressed={t.id === trip.id}
                key={t.id}
                onClick={() => choose(t.id)}
              >
                {t.name}
              </button>
            ))}
          </div>
          <div className="journey">
            <h2>{trip.name}</h2>
            <p>
              {trip.start_date || "Dates open"}{" "}
              {trip.end_date && " – " + trip.end_date}
            </p>
            <span>
              {stops.length} stops · {stops.at(-1)?.total || 0} nights ·{" "}
              {trip.visibility === "private" ? "Private" : "Shared"}
            </span>
          </div>
          <p>{trip.notes}</p>
          <details>
            <summary>Edit trip</summary>
            {form(trip)}
          </details>
          {stops.map((s) => {
            const pair = { trip_id: trip.id, campsite_id: s.campsite_id };
            return (
              <div className="entry" key={s.campsite_id}>
                <div className="line">
                  <strong>
                    Day {s.day} ·{" "}
                    {s.campsites ? (
                      <a href={"/campsites/" + s.campsites.slug}>
                        {s.campsites.name}
                      </a>
                    ) : (
                      "This camp is no longer here"
                    )}
                  </strong>
                  <span>{s.nights || 1} nights</span>
                </div>
                <p>{s.note}</p>
                <details>
                  <summary>Edit stop</summary>
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      const v = values(e);
                      run(() =>
                        read(
                          db
                            .from("trip_campsites")
                            .update(v)
                            .match(pair)
                            .select()
                            .single(),
                        ),
                      );
                    }}
                  >
                    <label>
                      Order
                      <input
                        type="number"
                        name="sort"
                        defaultValue={s.sort}
                        required
                      />
                    </label>
                    <label>
                      Nights
                      <input
                        type="number"
                        name="nights"
                        defaultValue={s.nights || 1}
                        min={1}
                        max={60}
                        required
                      />
                    </label>
                    <label>
                      Note
                      <input
                        name="note"
                        defaultValue={s.note}
                        maxLength={500}
                      />
                    </label>
                    <button>Save stop</button>
                    <button
                      type="button"
                      onClick={() =>
                        confirm("Remove this stop?") &&
                        run(() =>
                          read(db.from("trip_campsites").delete().match(pair)),
                        )
                      }
                    >
                      Remove stop
                    </button>
                  </form>
                </details>
              </div>
            );
          })}
          <form
            className="stopform"
            onSubmit={(e) => {
              e.preventDefault();
              const v = values(e);
              run(() =>
                read(
                  db.from("trip_campsites").insert({
                    ...v,
                    trip_id: trip.id,
                    sort: (stops.at(-1)?.sort || 0) + 10,
                  }),
                ),
              );
            }}
          >
            <label>
              <MapPin size={15} /> Campsite
              <select name="campsite_id" required defaultValue="">
                <option value="">Choose a stay</option>
                {remaining
                  .sort(
                    (a, b) =>
                      Number(starred.has(b.id)) - Number(starred.has(a.id)),
                  )
                  .map((c) => (
                    <option key={c.id} value={c.id}>
                      {starred.has(c.id) ? "♥ " : ""}
                      {c.name}
                    </option>
                  ))}
              </select>
            </label>
            <label>
              Nights
              <input
                type="number"
                name="nights"
                min={1}
                max={60}
                defaultValue={1}
                required
              />
            </label>
            <button className="primary">Add stop</button>
          </form>
          <p>
            People with the link will see your name, dates, stops and notes. A
            trip does not book a place to sleep.
          </p>
          {trip.visibility === "private" ? (
            <button
              onClick={() =>
                run(() =>
                  read(
                    db
                      .from("trips")
                      .update({ visibility: "link" })
                      .eq("id", trip.id)
                      .select()
                      .single(),
                  ),
                )
              }
            >
              Share with a link
            </button>
          ) : (
            <>
              <a href={link}>See the shared trip</a>
              <button
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(link);
                    copy(link);
                  } catch {
                    prompt("Copy this link", link);
                  }
                }}
              >
                {copied === link ? "Copied" : "Copy link"}
              </button>
              <button
                onClick={() =>
                  run(() =>
                    read(
                      db
                        .from("trips")
                        .update({
                          visibility: "private",
                          share_token: crypto.randomUUID().replaceAll("-", ""),
                        })
                        .eq("id", trip.id)
                        .select()
                        .single(),
                    ),
                  )
                }
              >
                Revoke link
              </button>
            </>
          )}
          <button
            onClick={() =>
              confirm("Delete this trip and its stops?") &&
              run(() =>
                read(
                  db.from("trips").delete().match({ id: trip.id, user_id: id }),
                ),
              )
            }
          >
            Delete trip
          </button>
        </div>
      ) : (
        <p>
          {data.trips.length
            ? "No trips match."
            : "Add dates now, or save places for later."}
        </p>
      )}
    </>
  );
}
