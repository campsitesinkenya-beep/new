"use client";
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
  review: ["rating", "body"],
  claim: ["role_at_camp", "phone", "evidence"],
  host: ["name", "town", "phone", "summary"],
  community: ["title", "body"],
  login: ["email", "password"],
  reset: ["password"],
  newsletter: ["email"],
};
export function Submit({ kind, id, p = {}, label }) {
  const router = useRouter();
  const [msg, set] = useState(""),
    [busy, wait] = useState(false);
  async function submit(e) {
    e.preventDefault();
    const form = e.currentTarget,
      v = Object.fromEntries(new FormData(form)),
      mode = e.nativeEvent.submitter.value;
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
      if (kind === "booking") {
        if (v.check_out <= v.check_in)
          throw Error("Choose a later check-out date.");
        const ref = await read(
          db.rpc("request_booking", { p: { ...v, campsite_id: id } }),
        );
        set(
          "Request " +
            ref +
            " received. Await owner confirmation before travelling.",
        );
        return;
      }
      const user_id = (await db.auth.getUser()).data.user?.id;
      if (!user_id) throw Error("Sign in to continue.");
      if (kind === "host") {
        await read(db.rpc("become_owner"));
        await read(
          db
            .from("campsites")
            .insert({
              ...v,
              owner_id: user_id,
              status: "pending",
              slug:
                v.name.toLowerCase().replace(/[^a-z0-9]+/g, "-") +
                "-" +
                crypto.randomUUID().slice(0, 8),
            }),
        );
      } else
        await read(
          db
            .from(
              {
                review: "reviews",
                claim: "listing_claims",
                community: "community_posts",
              }[kind],
            )
            .insert({ ...v, user_id, ...(id ? { campsite_id: id } : {}) }),
        );
      form.reset();
      set("Submitted successfully.");
      if (kind === "community") location.reload();
    } catch (err) {
      set(err.message);
    } finally {
      wait(false);
    }
  }
  return (
    <form className="panel stack" onSubmit={submit}>
      {fields[kind].map((k) => (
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
              min={k.startsWith("check_") ? today() : k === "children" ? 0 : 1}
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
  const router = useRouter();
  const [state, set] = useState(null);
  useEffect(() => {
    async function load() {
      const user = (await db.auth.getUser()).data.user;
      if (!user) return set({});
      const [saved, bookings, owned, roles] = await Promise.all([
        read(
          db
            .from("favourites")
            .select("campsites(name,slug)")
            .eq("user_id", user.id),
        ),
        read(
          db
            .from("booking_requests")
            .select(
              "id,user_id,reference,status,check_in,check_out,campsites(name),contact_name,contact_phone",
            ),
        ),
        read(
          db.from("campsites").select("id,name,status").eq("owner_id", user.id),
        ),
        read(db.from("user_roles").select("role").eq("user_id", user.id)),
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
      set({ user, saved, bookings, owned, pending });
    }
    load().catch((err) => set({ error: err.message }));
  }, []);
  if (!state) return <p>Loading account…</p>;
  if (state.error) return <p>{state.error}</p>;
  if (!state.user) return <Submit kind="login" label="Sign in" />;
  async function act(query) {
    try {
      await read(query);
      location.reload();
    } catch (e) {
      alert(e.message);
    }
  }
  return (
    <div className="stack">
      <p>{state.user.email}</p>
      <button
        onClick={async () => {
          await db.auth.signOut();
          router.push("/");
        }}
      >
        Sign out
      </button>
      {page === "host" && <Submit kind="host" label="Submit for review" />}
      <h2>Saved camps</h2>
      {state.saved.length
        ? state.saved.map(
            ({ campsites: c }) =>
              c && (
                <a key={c.slug} href={"/campsites/" + c.slug}>
                  {c.name}
                </a>
              ),
          )
        : "Tap the heart on a camp to save it."}
      <h2>Booking requests</h2>
      {state.bookings.map((b) => (
        <section key={b.id} className="panel">
          {b.campsites?.name} · {b.reference} · {b.check_in} – {b.check_out} ·{" "}
          {b.status}
          {b.user_id !== state.user.id && (
            <p>
              {b.contact_name} {b.contact_phone}
            </p>
          )}
          {b.user_id === state.user.id
            ? ["requested", "accepted"].includes(b.status) && (
                <button
                  onClick={() => act(db.rpc("cancel_booking", { bid: b.id }))}
                >
                  Cancel request
                </button>
              )
            : b.status === "requested" &&
              ["accepted", "declined"].map((s) => (
                <button
                  key={s}
                  onClick={() =>
                    act(
                      db
                        .from("booking_requests")
                        .update({ status: s })
                        .eq("id", b.id),
                    )
                  }
                >
                  {s === "accepted" ? "Accept" : "Decline"}
                </button>
              ))}
        </section>
      ))}
      <h2>My listings</h2>
      {state.owned.map((c) => (
        <p key={c.id}>
          {c.name} · {c.status}
        </p>
      ))}
      <a href="/host">Add a campsite</a>
      {state.pending && (
        <>
          <h2>Admin · Pending listings</h2>
          {state.pending.map((c) => (
            <section key={c.id} className="panel">
              {c.name} · {c.town}
              <p>{c.summary}</p>
              {["published", "rejected"].map((s) => (
                <button
                  key={s}
                  onClick={() =>
                    confirm("Change listing to " + s + "?") &&
                    act(
                      db
                        .from("campsites")
                        .update({ status: s })
                        .eq("id", c.id)
                        .eq("status", "pending"),
                    )
                  }
                >
                  {s === "published" ? "Publish" : "Reject"}
                </button>
              ))}
            </section>
          ))}
        </>
      )}
    </div>
  );
}
