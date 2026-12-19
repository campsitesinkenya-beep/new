"use client";
import Owner from "./owner";
import Admin from "./admin";
import { Settings } from "lucide-react";
import { useState } from "react";
import {
  LayoutGrid,
  TentTree,
  CalendarDays,
  Heart,
  ShieldCheck,
  Bell,
  Search,
  LogOut,
  Compass,
  Moon,
  Sun,
  CheckCheck,
  Clock,
  MapPinned,
  PanelLeft,
} from "lucide-react";
import { db, read, today } from "../lib/data";
import "./workspace.css";
export default function Workspace({ data, page }) {
  const { user, saved, bookings, owned, pending, role, notices } = data;
  const admin = role === "Admin",
    camper = role === "Camper";
  const [tab, select] = useState(
    page === "listings"
      ? "My listings"
      : page === "host"
        ? "List a camp"
        : page === "saved"
          ? "Saved camps"
          : "Overview",
  );
  const [dark, theme] = useState(false),
    [compact, collapse] = useState(false),
    [q, query] = useState(""),
    [days, range] = useState(14);
  const overview = tab === "Overview",
    name = user.email.split("@")[0].replace(/[._-]/g, " ");
  const links = [
    ["Overview", LayoutGrid],
    ["Bookings", CalendarDays],
    ["Saved camps", Heart],
    ["My listings", TentTree],
    ...(admin
      ? [
          ["Manage site", Settings],
          ["Approvals", ShieldCheck],
        ]
      : []),
    ["Notifications", Bell],
  ];
  const active = bookings.filter((b) => b.status === "accepted"),
    waiting = bookings.filter((b) => b.status === "requested");
  const stats = [
    [
      admin ? "Awaiting approval" : camper ? "Saved camps" : "My listings",
      admin ? pending.length : camper ? saved.length : owned.length,
      admin ? ShieldCheck : camper ? Heart : TentTree,
      admin ? "Approvals" : camper ? "Saved camps" : "My listings",
    ],
    ["Total requests", bookings.length, CalendarDays, "Bookings"],
    ["Awaiting reply", waiting.length, Clock, "Bookings"],
    ["Confirmed", active.length, CheckCheck, "Bookings"],
  ];
  const series = Array.from({ length: days }, (_, i) => {
    const date = new Date(Date.parse(today()) - (days - i - 1) * 86400000)
      .toISOString()
      .slice(0, 10);
    const rows = bookings.filter(
      (b) =>
        new Date(b.created_at).toLocaleDateString("sv-SE", {
          timeZone: "Africa/Nairobi",
        }) === date,
    );
    return {
      date,
      n: rows.length,
      a: rows.filter((b) => b.status === "accepted").length,
    };
  });
  const peak = Math.max(1, ...series.map((x) => x.n));
  async function act(req) {
    try {
      await read(req);
      location.reload();
    } catch (e) {
      alert(e.message);
    }
  }
  function go(t) {
    select(t);
    query("");
  }
  const matches = (...v) =>
    v.join(" ").toLowerCase().includes(q.trim().toLowerCase());
  const records = bookings
    .filter((b) =>
      matches(b.reference, b.campsites?.name, b.status, b.contact_name),
    )
    .sort((a, b) => b.created_at.localeCompare(a.created_at));
  const list =
    tab === "Approvals"
      ? pending
      : tab === "Saved camps"
        ? saved.map((s) => s.campsites).filter(Boolean)
        : tab === "Notifications"
          ? notices
          : owned;
  const filtered = list.filter((c) =>
    matches(c.title, c.body, c.name, c.status, c.town),
  );
  return (
    <div className={"desk " + (dark ? "night " : "") + (compact ? "mini" : "")}>
      <div className="rail">
        <div className="line">
          <a href="/" className="logo">
            <img width="40" height="40" alt="" src="/SVG/camp-kenya.svg" />
            <span>Camp Kenya</span>
          </a>
          <button
            aria-label="Toggle sidebar"
            onClick={() => collapse(!compact)}
          >
            <PanelLeft size={18} />
          </button>
        </div>
        <div className="links">
          {links.map(([t, I]) => (
            <button
              key={t}
              title={t}
              aria-pressed={tab === t}
              onClick={() => go(t)}
            >
              <I size={19} />
              <span>{t}</span>
            </button>
          ))}
        </div>
        <div className="promo">
          <Compass />
          <strong>Find your wild</strong>
          <a href="/campsites">Explore camps →</a>
        </div>
        <button
          title="Sign out"
          onClick={async () => {
            await db.auth.signOut();
            location.assign(new URL("/", location.origin).href);
          }}
        >
          <LogOut size={18} />
          <span>Sign out</span>
        </button>
      </div>
      <div className="work">
        <div className="tools">
          <div>
            <h2>{overview ? "Dashboard" : tab}</h2>
            <small>
              {new Date().toLocaleDateString("en-GB", {
                dateStyle: "long",
                timeZone: "Africa/Nairobi",
              })}
            </small>
          </div>
          {tab !== "List a camp" && (
            <label>
              <Search size={18} />
              <input
                type="search"
                placeholder={
                  "Search " + (overview ? "bookings" : tab.toLowerCase())
                }
                value={q}
                onChange={(e) => query(e.target.value)}
              />
            </label>
          )}
          <button aria-label="Switch theme" onClick={() => theme(!dark)}>
            {dark ? <Sun /> : <Moon />}
          </button>
          <button
            aria-label="Notifications"
            onClick={() => go("Notifications")}
          >
            <Bell />
            {notices.some((n) => !n.read_at) && <i />}
          </button>
          <div className="identity">
            <b>{name[0]}</b>
            <div>
              {name}
              <small>{role}</small>
            </div>
          </div>
        </div>
        {overview && (
          <>
            <div className="welcome">
              <span>Camp Kenya &nbsp; / &nbsp; {role}</span>
              <h1>
                {admin
                  ? "Review campsite submissions"
                  : camper
                    ? "Plan your next escape"
                    : "Manage your campsites"}
              </h1>
              {camper ? (
                <a href="/map">Explore the map →</a>
              ) : (
                <button onClick={() => go(admin ? "Approvals" : "List a camp")}>
                  {admin ? "Review listings" : "Add a campsite"} →
                </button>
              )}
            </div>
            <div className="metrics">
              {stats.map(([title, n, I, target]) => (
                <button key={title} onClick={() => go(target)}>
                  <I />
                  <span>{title}</span>
                  <strong>{n}</strong>
                </button>
              ))}
            </div>
            <div className="charts">
              <section>
                <div className="line">
                  <h3>Booking activity</h3>
                  <div>
                    {[7, 14, 30].map((d) => (
                      <button
                        key={d}
                        aria-pressed={days === d}
                        onClick={() => range(d)}
                      >
                        {d}D
                      </button>
                    ))}
                  </div>
                </div>
                <small>
                  Requests by day · <em>Confirmed</em> · Nairobi time
                </small>
                <div className="bars">
                  {series.map(({ date, n, a }, i) => (
                    <div
                      key={date}
                      title={
                        date + " · " + n + " requests, " + a + " confirmed"
                      }
                    >
                      <div style={{ height: (n / peak) * 100 + "%" }}>
                        <div style={{ height: (n ? a / n : 0) * 100 + "%" }} />
                      </div>
                      <small>
                        {i % Math.ceil(days / 14) === 0 ? date.slice(-2) : ""}
                      </small>
                    </div>
                  ))}
                  {!series.some((s) => s.n) && (
                    <span>No requests in this period</span>
                  )}
                </div>
              </section>
              <section>
                <h3>Booking status</h3>
                {[
                  "requested",
                  "accepted",
                  "declined",
                  "cancelled",
                  "completed",
                ].map((s) => {
                  const n = bookings.filter((b) => b.status === s).length;
                  return (
                    <div className="status" key={s}>
                      <div className="line">
                        {s}
                        <b>{n}</b>
                      </div>
                      <div>
                        <div
                          style={{
                            width: (100 * n) / (bookings.length || 1) + "%",
                          }}
                        />
                      </div>
                    </div>
                  );
                })}
              </section>
            </div>
          </>
        )}
        <section className="detailsBox">
          <div className="line">
            <h3>{overview ? "Recent bookings" : tab}</h3>
            {overview && (
              <button onClick={() => go("Bookings")}>View all →</button>
            )}
            {tab === "My listings" && (
              <button onClick={() => go("List a camp")}>+ Add campsite</button>
            )}
          </div>
          {admin && tab === "Manage site" ? (
            <Admin user={user} search={q} />
          ) : overview || tab === "Bookings" ? (
            records.length ? (
              <div className="scroll">
                <table>
                  <thead>
                    <tr>
                      {[
                        "Campsite",
                        "Reference",
                        "Check-in",
                        "Check-out",
                        "Status",
                        "Actions",
                      ].map((x) => (
                        <th key={x}>{x}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {records
                      .slice(0, overview && !q ? 5 : undefined)
                      .map((b) => (
                        <tr key={b.id}>
                          <td>
                            {b.campsites?.name}
                            {b.user_id !== user.id && (
                              <small>
                                {b.contact_name} {b.contact_phone}
                                <br />
                                {b.contact_email}
                                <br />
                                {b.adults} adults · {b.children} children ·{" "}
                                {b.accommodation_types?.name}
                                {b.special_requests && (
                                  <details>
                                    <summary>Requests</summary>
                                    {b.special_requests}
                                  </details>
                                )}
                              </small>
                            )}
                          </td>
                          <td>{b.reference}</td>
                          <td>{b.check_in}</td>
                          <td>{b.check_out}</td>
                          <td>
                            <mark className={b.status}>{b.status}</mark>
                          </td>
                          <td>
                            {b.user_id === user.id
                              ? ["requested", "accepted"].includes(
                                  b.status,
                                ) && (
                                  <button
                                    onClick={() =>
                                      confirm("Cancel this request?") &&
                                      act(
                                        db.rpc("cancel_booking", { bid: b.id }),
                                      )
                                    }
                                  >
                                    Cancel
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
                                          .eq("id", b.id)
                                          .eq("status", "requested"),
                                      )
                                    }
                                  >
                                    {s === "accepted" ? "Accept" : "Decline"}
                                  </button>
                                ))}
                          </td>
                        </tr>
                      ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <p>{q ? "No matching bookings." : "No bookings yet."}</p>
            )
          ) : ["My listings", "List a camp"].includes(tab) ? (
            <Owner
              key={tab}
              user={user}
              owned={owned}
              registering={tab === "List a camp"}
              search={q}
            />
          ) : filtered.length ? (
            filtered.map((c) => (
              <div className="entry" key={c.id || c.slug}>
                {c.slug ? (
                  <a href={"/campsites/" + c.slug}>{c.name} →</a>
                ) : (
                  <strong>{c.title || c.name}</strong>
                )}
                <p>
                  {c.town} {c.summary || c.body || c.status}
                </p>
                {tab === "Approvals" &&
                  ["published", "rejected"].map((s) => (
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
              </div>
            ))
          ) : (
            <p>
              No {q ? "matching " : ""}
              {tab.toLowerCase()} yet.
            </p>
          )}
        </section>
        <div className="line">
          <a href="/map">
            <MapPinned size={16} /> Map
          </a>
          <button
            onClick={async () => {
              await db.auth.signOut();
              location.reload();
            }}
          >
            Sign out
          </button>
        </div>
      </div>
    </div>
  );
}
