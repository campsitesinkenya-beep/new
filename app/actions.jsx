"use client";
import { attribution } from "../lib/growth";
import { Receipt } from "./tracking";
import Workspace from "./workspace";
import { useRouter } from "next/navigation";
import { useEffect, useState, useRef } from "react";
import { db, read, today } from "../lib/data";
import { Heart, MapPin, Search, CalendarDays, Users } from "lucide-react";
export function Account() {
  const [inApp, set] = useState(false);
  useEffect(() => {
    const { data } = db.auth.onAuthStateChange((_, s) => set(!!s));
    return () => data.subscription.unsubscribe();
  }, []);
  return <a href="/account">{inApp ? "Account" : "Sign in"}</a>;
}
export function Finder({ p }) {
  const [date, set] = useState(p.checkin || "");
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
      <label>
        <CalendarDays />
        <span>
          Check in
          <input
            required={!!p.checkout}
            type="date"
            name="checkin"
            min={today()}
            value={date}
            onChange={(e) => set(e.target.value)}
          />
        </span>
      </label>
      <label>
        <span>
          Check out
          <input
            type="date"
            name="checkout"
            disabled={!date}
            required={!!date}
            min={
              date
                ? new Date(Date.parse(date) + 86400000)
                    .toISOString()
                    .slice(0, 10)
                : today()
            }
            defaultValue={p.checkout}
          />
        </span>
      </label>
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
      <button>
        <Search size={18} />
        Search campsites
      </button>
    </form>
  );
}
export function Nearby() {
  const router = useRouter();
  const [msg, set] = useState("");
  return (
    <>
      <button
        onClick={() => {
          if (!navigator.geolocation) return set("Location unavailable");
          set("Locating…");
          navigator.geolocation.getCurrentPosition(
            ({ coords: c }) =>
              router.push(
                "/campsites?sort=nearest&radius=100&lat=" +
                  c.latitude.toFixed(2) +
                  "&lng=" +
                  c.longitude.toFixed(2),
              ),
            () => set("Location unavailable. Search by town instead."),
            { timeout: 9000 },
          );
        }}
      >
        Near me
      </button>
      {msg}
    </>
  );
}
export function Save({ id }) {
  const router = useRouter();
  const [saved, set] = useState(false);
  useEffect(() => {
    db.auth.getSession().then(({ data: { session } }) => {
      if (session)
        db.from("favourites")
          .select("campsite_id")
          .eq("user_id", session.user.id)
          .eq("campsite_id", id)
          .then(({ data }) => set(!!data?.length));
    });
  }, [id]);
  return (
    <button
      className="heart"
      aria-label="Save camp"
      aria-pressed={saved}
      onClick={async () => {
        const u = (await db.auth.getUser()).data.user;
        if (!u) return router.push("/account");
        const pair = { user_id: u.id, campsite_id: id };
        const { error } = await (saved
          ? db.from("favourites").delete().match(pair)
          : db.from("favourites").insert(pair));
        if (error) alert(error.message);
        else set(!saved);
      }}
    >
      <Heart size={19} fill={saved ? "#ce542a" : "none"} />
    </button>
  );
}
export function MapView({ items }) {
  const ref = useRef(null);
  useEffect(() => {
    let map,
      closed = false;
    import("leaflet").then(({ default: L }) => {
      if (closed) return;
      map = L.map(ref.current).setView([0, 37], 6);
      L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
        attribution:
          '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
      }).addTo(map);
      const pts = [];
      for (const c of items) {
        if (c.lat == null || c.lng == null) continue;
        const pt = [c.lat, c.lng],
          a = document.createElement("a");
        a.href = "/campsites/" + encodeURIComponent(c.slug);
        a.textContent = c.name;
        pts.push(pt);
        L.circleMarker(pt, {
          color: "#fff",
          fillColor: "#b84716",
          fillOpacity: 1,
          radius: 8,
          weight: 2,
        })
          .bindPopup(a)
          .addTo(map);
      }
      if (pts.length) map.fitBounds(pts, { padding: [30, 30], maxZoom: 14 });
    });
    return () => {
      closed = true;
      map?.remove();
    };
  }, [items]);
  return <div ref={ref} style={{ height: "55vh", marginBlock: 20 }} />;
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

  login: ["email", "password"],
  reset: ["password"],
  newsletter: ["email"],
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
      v = { ...Object.fromEntries(new FormData(form)), ...fixed },
      mode = e.nativeEvent.submitter?.value;
    wait(true);
    set("");
    try {
      if (kind === "login" || kind === "reset") {
        const res =
          mode === "recover"
            ? await db.auth.resetPasswordForEmail(v.email, {
                redirectTo: location.origin + "/reset",
              })
            : kind === "reset"
              ? await db.auth.updateUser(v)
              : mode === "register"
                ? await db.auth.signUp(v)
                : await db.auth.signInWithPassword(v);
        if (res.error) throw res.error;
        if (mode === "recover" || (mode === "register" && !res.data.session))
          return set("Check your email for the next step.");
        if (kind === "reset") router.replace("/account");
        else location.reload();
        return;
      }
      if (kind === "newsletter") {
        await read(
          db.rpc("newsletter_subscribe", { mail: v.email, src: "home" }),
        );
        set("Subscription received.");
        return;
      }
      if (kind === "inquiry") {
        await read(db.rpc("send_inquiry", { p: { ...v, campsite_id: id } }));
        form.reset();
        set("Inquiry sent.");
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
          ? "Claim sent for admin review. Check your notifications for a decision."
          : "Submitted successfully.",
      );
    } catch (err) {
      set(
        err.code === "23505" && kind === "claim"
          ? "Your claim is already awaiting review."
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
          Accommodation
          <select name="accommodation_type_id" required>
            <option value="">Choose accommodation</option>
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
      {kind === "login" && (
        <>
          <button value="register" disabled={busy}>
            Create account
          </button>
          <button value="recover" formNoValidate disabled={busy}>
            Send password reset email
          </button>
        </>
      )}
      <span role="status">{msg}</span>
    </form>
  );
}
export function Dashboard({ page }) {
  const [state, set] = useState(null);
  useEffect(() => {
    async function load() {
      const user = (await db.auth.getUser()).data.user;
      if (!user) return set({});
      const [profile, saved, bookings, owned, roles, notices] =
        await Promise.all([
          read(
            db
              .from("profiles")
              .select("avatar_url,display_name")
              .eq("id", user.id)
              .single(),
          ),
          read(
            db
              .from("favourites")
              .select("campsite_id,campsites(id,name,slug)")
              .eq("user_id", user.id),
          ),
          read(
            db
              .from("booking_requests")
              .select(
                "id,created_at,user_id,reference,status,owner_note,check_in,check_out,campsites(name),contact_name,contact_phone,contact_email,adults,children,special_requests,accommodation_types(name)",
              ),
          ),
          read(
            db
              .from("campsites")
              .select("id,name,status")
              .eq("owner_id", user.id),
          ),
          read(db.from("user_roles").select("role").eq("user_id", user.id)),
          read(
            db
              .from("notifications")
              .select("id,title,body,read_at,created_at")
              .eq("user_id", user.id)
              .order("created_at", { ascending: false })
              .limit(500),
          ),
        ]);
      const pending = roles.some((r) =>
        ["admin", "super_admin"].includes(r.role),
      )
        ? await read(
            db
              .from("campsites")
              .select("id,name,town,summary")
              .eq("status", "pending"),
          )
        : null;
      set({
        user,
        profile,
        saved,
        bookings,
        owned,
        pending,
        notices,
        role: pending
          ? "Admin"
          : owned.length || roles.some((r) => r.role === "owner")
            ? "Owner"
            : "Camper",
      });
    }
    load().catch((err) => set({ error: err.message }));
  }, []);
  if (!state) return <p>Loading account…</p>;
  if (state.error) return <p>{state.error}</p>;
  if (!state.user) return <Submit kind="login" label="Sign in" />;
  return (
    <Workspace
      data={state}
      page={
        page === "account" &&
        new URLSearchParams(window.location.search).has("bookings")
          ? "bookings"
          : page === "account" &&
              new URLSearchParams(window.location.search).has("listings")
            ? "listings"
            : page
      }
    />
  );
}

export function Claim({ id }) {
  const [user, set] = useState(null);
  useEffect(() => {
    const { data } = db.auth.onAuthStateChange((event, s) =>
      set(s?.user || null),
    );
    return () => data.subscription.unsubscribe();
  }, []);
  return (
    <details className="claimbox">
      <summary data-event="claim_click" className="btn orange">
        Claim listing
      </summary>
      <p>
        Only owners and authorised managers can claim a listing. An
        administrator reviews your evidence before granting access.
      </p>
      {user ? (
        <Submit kind="claim" id={id} label="Submit claim" />
      ) : (
        <>
          <p>Sign in or create an account to continue.</p>
          <Submit kind="login" label="Sign in" />
        </>
      )}
    </details>
  );
}
