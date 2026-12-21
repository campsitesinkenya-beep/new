"use client";
import { attribution } from "../lib/growth";
import Receipt from "./receipt";
import dynamic from "next/dynamic";
import { DateRange } from "./date-field";
import { weekend } from "../lib/trips";
import { useRouter } from "next/navigation";
import { useEffect, useState, useRef } from "react";
import { read, today } from "../lib/basics";
import { account, withAccount } from "../lib/session";
import { MapPin, Search, CalendarDays, Users, LocateFixed } from "lucide-react";
const SignIn = dynamic(() => import("./sign-in"));
export function Finder({ p, quick = false }) {
  const [start, setStart] = useState(p.checkin || ""),
    [end, setEnd] = useState(p.checkout || "");
  const breaks = quick
    ? [
        ["This weekend", weekend(today())],
        ["Next weekend", weekend(today(), 1)],
      ]
    : [];
  return (
    <form className="finder" action="/campsites">
      <label>
        <MapPin />
        <span>
          Where in Kenya?
          <input
            name="q"
            defaultValue={p.q}
            placeholder="Naivasha, Diani, Mara…"
          />
        </span>
      </label>
      <DateRange
        start={start}
        end={end}
        icon={<CalendarDays aria-hidden="true" />}
        onChange={(from, to) => {
          setStart(from);
          setEnd(to);
        }}
      />
      <label>
        <Users />
        <span>
          Guests
          <input
            name="guests"
            type="number"
            min="1"
            max="100"
            defaultValue={p.guests || 2}
          />
        </span>
      </label>
      <button className="finder-go">
        <Search size={18} />
        Search campsites
      </button>
      {breaks.length > 0 && (
        <div className="finder-quick">
          {breaks.map(([label, dates]) => (
            <button
              type="button"
              key={label}
              aria-pressed={start === dates.checkin && end === dates.checkout}
              suppressHydrationWarning
              onClick={() => {
                setStart(dates.checkin);
                setEnd(dates.checkout);
              }}
            >
              {label}
            </button>
          ))}
        </div>
      )}
    </form>
  );
}
export function Nearby({ base = "/campsites", params = {} }) {
  const router = useRouter();
  const [msg, set] = useState("");
  return (
    <>
      <button
        onClick={() => {
          if (!navigator.geolocation)
            return set("We could not find where you are");
          set("Locating…");
          navigator.geolocation.getCurrentPosition(
            ({ coords: c }) => {
              const query = new URLSearchParams(params);
              query.set("sort", "nearest");
              query.set("radius", "100");
              query.set("lat", c.latitude.toFixed(2));
              query.set("lng", c.longitude.toFixed(2));
              set("");
              router.push(base + "?" + query + "#stays");
            },
            () =>
              set(
                "We could not find where you are. Search for a town instead.",
              ),
            { timeout: 9000 },
          );
        }}
      >
        <LocateFixed size={17} aria-hidden="true" /> Near me
      </button>
      {msg && <small role="status">{msg}</small>}
    </>
  );
}
const fields = {
  booking: [
    "check_in",
    "check_out",
    "adults",
    "children",
    "contact_name",
    "contact_email",
    "contact_phone",
    "special_requests",
  ],
  inquiry: ["name", "email", "message"],
  review: ["rating", "body"],
  claim: ["role_at_camp", "phone", "evidence"],

  reset: ["password"],
};
export function Submit({
  kind,
  id,
  p = {},
  label,
  units = [],
  fixed,
  onIssued,
}) {
  const locked = useRef(false),
    submission = useRef(null);
  const [receipt, issued] = useState(null);
  const router = useRouter();
  const [msg, set] = useState(""),
    [busy, wait] = useState(false);
  async function submit(e) {
    e.preventDefault();
    if (locked.current) return;
    locked.current = true;
    const form = e.currentTarget,
      v = { ...Object.fromEntries(new FormData(form)), ...fixed };
    wait(true);
    set("");
    try {
      const { db } = await account();
      if (kind === "reset") {
        const res = await db.auth.updateUser(v);
        if (res.error) throw res.error;
        router.replace("/account");
        return;
      }
      if (kind === "inquiry") {
        await read(db.rpc("send_inquiry", { p: { ...v, campsite_id: id } }));
        form.reset();
        set("Message sent.");
        return;
      }
      if (kind === "booking") {
        if (v.check_out <= v.check_in)
          throw Error("Choose a later check-out date.");
        const result = await read(
          db.rpc("ck_request_once", {
            request_id: (submission.current ??= crypto.randomUUID()),
            p: { ...v, campsite_id: id, source: attribution() },
          }),
        );
        issued(result);
        onIssued?.();
        return;
      }
      const user_id = (await db.auth.getUser()).data.user?.id;
      if (!user_id) throw Error("Sign in to continue.");
      await read(
        db
          .from(
            {
              review: "reviews",
              claim: "listing_claims",
            }[kind],
          )
          .insert({ ...v, user_id, ...(id ? { campsite_id: id } : {}) }),
      );
      form.reset();
      set(
        kind === "claim"
          ? "We got your claim. We will send the answer to your notifications."
          : "Sent. Thank you.",
      );
    } catch (err) {
      set(
        err.code === "23505" && kind === "claim"
          ? "We are already checking your claim."
          : err.message,
      );
    } finally {
      locked.current = false;
      wait(false);
    }
  }
  if (receipt) return <Receipt value={receipt} />;
  return (
    <form className="panel stack" onSubmit={submit}>
      {units.length > 0 && (
        <label>
          Where to sleep
          <select name="accommodation_type_id" required>
            <option value="">Choose where to sleep</option>
            {units.map((u) => (
              <option key={u.id} value={u.id}>
                {u.name}
              </option>
            ))}
          </select>
        </label>
      )}
      {fields[kind]
        .filter((k) => !fixed || !(k in fixed))
        .map((k) => (
          <label key={k}>
            {k.replaceAll("_", " ")}
            {["body", "summary", "special_requests", "evidence"].includes(k) ? (
              <textarea
                name={k}
                required={k !== "special_requests"}
                minLength={kind === "review" ? 20 : 5}
              />
            ) : (
              <input
                name={k}
                required={!["children"].includes(k)}
                type={
                  k.includes("email")
                    ? "email"
                    : k === "password"
                      ? "password"
                      : k.startsWith("check_")
                        ? "date"
                        : ["adults", "children", "rating"].includes(k)
                          ? "number"
                          : "text"
                }
                min={
                  k.startsWith("check_") ? today() : k === "children" ? 0 : 1
                }
                max={k === "rating" ? 5 : undefined}
                defaultValue={
                  {
                    adults: p.guests || 2,
                    children: 0,
                    check_in: p.checkin,
                    check_out: p.checkout,
                  }[k]
                }
              />
            )}
          </label>
        ))}
      <button disabled={busy}>{label}</button>
      <span role="status">{msg}</span>
    </form>
  );
}
export function Claim({ id }) {
  const [user, set] = useState(null),
    [open, show] = useState(false);
  useEffect(() => {
    return withAccount((db) => {
      const { data } = db.auth.onAuthStateChange((event, s) =>
        set(s?.user || null),
      );
      return () => data.subscription.unsubscribe();
    });
  }, []);
  return (
    <details
      className="claimbox"
      onToggle={(e) => e.currentTarget.open && show(true)}
    >
      <summary data-event="claim_click" className="btn orange">
        Claim listing
      </summary>
      <p>
        Only the owner or manager can claim a listing. Our team checks your
        proof first.
      </p>
      {user ? (
        <Submit kind="claim" id={id} label="Submit claim" />
      ) : (
        open && <SignIn title="Sign in to claim this camp" />
      )}
    </details>
  );
}
