"use client";
import { ICON } from "../lib/brand";
import { PAGE_SIZE } from "../lib/pagination";
import { statuses } from "../lib/stays";
import Camper, { camperLinks } from "./camper";
import { isHistory } from "../lib/planner";
import Owner from "./owner";
import Admin from "./admin";
import AwardBadges from "./award-badges";
import Approvals from "./approvals";
import Claims from "./claims";
import MyClaims from "./my-claims";
import ExportCamps from "./export-camps";
import dynamic from "next/dynamic";
import { Settings, Store } from "lucide-react";
import { useState } from "react";
import {
  Award,
  Download,
  KeyRound,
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
  ChevronLeft,
  ChevronRight,
  Clock,
  MapPinned,
  PanelLeft,
} from "lucide-react";
import { db, read, today } from "../lib/data";
import "./workspace.css";
const ShopAdmin = dynamic(() => import("./shop-admin"));
export default function Workspace({ data, page }) {
  const { user, bookings, owned, role } = data;
  const [toCheck, countToCheck] = useState(data.pending?.length || 0),
    [claims, countClaims] = useState(data.claims || 0),
    [profile, updateProfile] = useState(data.profile),
    [notices, updateNotices] = useState(data.notices),
    [saved, updateSaved] = useState(data.saved),
    [mode, changeMode] = useState("All"),
    [resultPage, chooseResultPage] = useState(0);
  async function mark(id) {
    const read_at = new Date().toISOString();
    let req = db
      .from("notifications")
      .update({ read_at })
      .eq("user_id", user.id)
      .is("read_at", null);
    if (id) req = req.eq("id", id);
    const { error } = await req;
    if (error) return alert(error.message);
    updateNotices((old) =>
      old.map((n) => (!id || n.id === id ? { ...n, read_at } : n)),
    );
  }
  async function unsave(c) {
    const { error } = await db
      .from("favourites")
      .delete()
      .match({ user_id: user.id, campsite_id: c.id });
    if (error) return alert(error.message);
    updateSaved((old) => old.filter((s) => s.campsites?.id !== c.id));
  }
  const admin = role === "Admin",
    camper = role === "Camper";
  const [tab, select] = useState(
    page === "notifications"
      ? "Notifications"
      : page === "bookings"
        ? "Bookings"
        : page === "claims" && role === "Admin"
          ? "Owner claims"
          : ["listings", "claims"].includes(page)
            ? "My listings"
            : page === "saved"
              ? "Saved camps"
              : role === "Admin" && page === "export"
                ? "Export camps"
                : role === "Admin" && page === "badges"
                  ? "Award badges"
                  : role === "Admin" && page === "shop"
                    ? "Shop"
                    : page === "orders"
                      ? "Shop orders"
                      : "Overview",
  );
  const [dark, theme] = useState(false),
    [compact, collapse] = useState(false),
    [q, query] = useState(""),
    [days, range] = useState(14);
  const overview = tab === "Overview",
    name =
      profile?.display_name || user.email.split("@")[0].replace(/[._-]/g, " ");
  const links = [
    ["Overview", LayoutGrid],
    ["Bookings", CalendarDays],
    ["Saved camps", Heart],
    ...camperLinks,
    ["My listings", TentTree],
    ...(admin
      ? [
          ["Manage site", Settings],
          ["Shop", Store],
          ["Award badges", Award],
          ["Export camps", Download],
          ["Approvals", ShieldCheck],
          ["Owner claims", KeyRound],
        ]
      : []),
    ["Notifications", Bell],
  ];
  const active = bookings.filter((b) => b.status === "accepted"),
    waiting = bookings.filter((b) => b.status === "requested");
  const stats = [
    [
      admin ? "Waiting for approval" : camper ? "Saved camps" : "My listings",
      admin ? toCheck : camper ? saved.length : owned.length,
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
    chooseResultPage(0);
  }
  const matches = (...v) =>
    v.join(" ").toLowerCase().includes(q.trim().toLowerCase());
  const records = bookings
    .filter(
      (b) =>
        overview ||
        mode === "All" ||
        isHistory(b, today()) === (mode === "History"),
    )
    .filter((b) =>
      matches(b.reference, b.campsites?.name, b.status, b.contact_name),
    )
    .sort((a, b) => b.created_at.localeCompare(a.created_at));
  const list =
    tab === "Saved camps"
      ? saved.map((s) => s.campsites).filter(Boolean)
      : tab === "Notifications"
        ? notices
        : owned;
  const filtered = list.filter((c) =>
    matches(c.title, c.body, c.name, c.status, c.town),
  );
  const paged = ["Bookings", "Saved camps", "Notifications"].includes(tab);
  const total = tab === "Bookings" ? records.length : filtered.length;
  const pageCount = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const currentPage = Math.min(resultPage, pageCount - 1);
  const from = currentPage * PAGE_SIZE;
  return (
    <div className={"desk " + (dark ? "night " : "") + (compact ? "mini" : "")}>
      <div className="rail">
        <div className="line">
          <a href="/" className="logo">
            <img width="40" height="40" alt="" src={ICON} />
            <span>Campsites in Kenya</span>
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
              {t === "Owner claims" && claims > 0 && (
                <b className="rail-count">{claims}</b>
              )}
            </button>
          ))}
        </div>
        <div className="promo">
          <Compass />
          <strong>Find your wild</strong>
          <a href="/campsites">See camps →</a>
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
          {!["My profile", "Privacy & account"].includes(tab) && (
            <label>
              <Search size={18} />
              <input
                type="search"
                placeholder={
                  "Search " + (overview ? "bookings" : tab.toLowerCase())
                }
                value={q}
                onChange={(e) => {
                  query(e.target.value);
                  chooseResultPage(0);
                }}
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
            {profile?.avatar_url ? (
              <img className="portrait" alt="" src={profile.avatar_url} />
            ) : (
              <b>{name[0]}</b>
            )}
            <div>
              {name}
              <small>{role}</small>
            </div>
          </div>
        </div>
        {overview && (
          <>
            <div className="welcome">
              <span>Campsites in Kenya &nbsp; / &nbsp; {role}</span>
              <h1>
                {admin
                  ? "Check new campsites"
                  : camper
                    ? "Plan your next trip"
                    : "Look after your campsites"}
              </h1>
              {camper ? (
                <a href="/map">Open the map →</a>
              ) : admin ? (
                <>
                  <button onClick={() => go("Approvals")}>
                    Review listings →
                  </button>
                  {claims > 0 && (
                    <button onClick={() => go("Owner claims")}>
                      {claims === 1
                        ? "1 person wants to claim a camp"
                        : claims + " people want to claim a camp"}{" "}
                      →
                    </button>
                  )}
                </>
              ) : (
                <a href="/host?apply=1">Add a campsite →</a>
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
                  <h3>Booking requests over time</h3>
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
              <a href="/host?apply=1">+ Add campsite</a>
            )}
          </div>
          {tab === "Bookings" && (
            <div className="management">
              <div className="switches">
                {["All", "Upcoming", "History"].map((x) => (
                  <button
                    key={x}
                    aria-pressed={mode === x}
                    onClick={() => {
                      changeMode(x);
                      chooseResultPage(0);
                    }}
                  >
                    {x}
                  </button>
                ))}
              </div>
            </div>
          )}
          {tab === "Notifications" && notices.some((n) => !n.read_at) && (
            <button onClick={() => mark()}>Mark all as read</button>
          )}
          {camperLinks.some(([t]) => t === tab) ? (
            <Camper
              key={tab}
              tab={tab}
              user={user}
              q={q}
              saved={saved}
              updateProfile={updateProfile}
            />
          ) : admin && tab === "Manage site" ? (
            <Admin user={user} search={q} />
          ) : admin && tab === "Approvals" ? (
            <Approvals user={user} q={q} count={countToCheck} />
          ) : admin && tab === "Owner claims" ? (
            <Claims q={q} count={countClaims} />
          ) : admin && tab === "Shop" ? (
            <ShopAdmin user={user} q={q} />
          ) : admin && tab === "Export camps" ? (
            <ExportCamps />
          ) : admin && tab === "Award badges" ? (
            <AwardBadges />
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
                      .slice(
                        overview ? 0 : from,
                        overview ? 5 : from + PAGE_SIZE,
                      )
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
                          <td>
                            {b.reference}
                            {b.owner_note && <small>{b.owner_note}</small>}
                          </td>
                          <td>{b.check_in}</td>
                          <td>{b.check_out}</td>
                          <td>
                            <mark className={b.status}>
                              {statuses[b.status] || b.status}
                            </mark>
                          </td>
                          <td>
                            {b.user_id === user.id
                              ? (b.status === "requested" ||
                                  b.check_out > today()) &&
                                ["requested", "accepted"].includes(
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
                              : (b.status === "requested"
                                  ? ["accepted", "declined"]
                                  : b.status === "accepted"
                                    ? [
                                        b.check_out <= today()
                                          ? "completed"
                                          : "cancelled",
                                      ]
                                    : []
                                ).map((s) => (
                                  <button
                                    key={s}
                                    onClick={() => {
                                      const note = prompt(
                                        {
                                          accepted: "Confirm",
                                          declined: "Decline",
                                          completed: "Complete",
                                          cancelled: "Cancel",
                                        }[s] +
                                          " " +
                                          b.reference +
                                          "? Optional note for the camper:",
                                        b.owner_note || "",
                                      );
                                      if (note === null) return;
                                      act(
                                        db
                                          .from("booking_requests")
                                          .update({
                                            status: s,
                                            owner_note: note.trim() || null,
                                          })
                                          .eq("id", b.id)
                                          .eq("status", b.status)
                                          .select("id")
                                          .single(),
                                      );
                                    }}
                                  >
                                    {
                                      {
                                        accepted: "Confirm",
                                        declined: "Decline",
                                        completed: "Complete",
                                        cancelled: "Cancel",
                                      }[s]
                                    }
                                  </button>
                                ))}
                          </td>
                        </tr>
                      ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <p>{q ? "No bookings match." : "No bookings yet."}</p>
            )
          ) : tab === "My listings" ? (
            <>
              <MyClaims user={user} owned={owned} />
              <Owner key={tab} user={user} owned={owned} search={q} />
            </>
          ) : filtered.length ? (
            filtered.slice(from, from + PAGE_SIZE).map((c) => (
              <div className="entry" key={c.id || c.slug}>
                {c.slug ? (
                  <a href={"/campsites/" + c.slug}>{c.name} →</a>
                ) : (
                  <strong>{c.title || c.name}</strong>
                )}
                <p>
                  {c.town} {c.summary || c.body || c.status}
                </p>
                {tab === "Saved camps" && (
                  <button onClick={() => unsave(c)}>Remove from saved</button>
                )}
                {tab === "Notifications" && (
                  <>
                    <small>
                      {new Date(c.created_at).toLocaleDateString("en-KE")}
                    </small>
                    {/^\/(?!\/)/.test(c.link || "") && (
                      <a href={c.link}>Open →</a>
                    )}
                    {c.read_at ? (
                      <small>Read</small>
                    ) : (
                      <button onClick={() => mark(c.id)}>Mark as read</button>
                    )}
                  </>
                )}
              </div>
            ))
          ) : (
            <p>
              No {q ? "matching " : ""}
              {tab.toLowerCase()} yet.
            </p>
          )}
          {paged && pageCount > 1 && (
            <nav
              className="result-pages workspace-pages"
              aria-label={tab + " pages"}
            >
              <div className="pager-surface">
                <p className="pager-summary" aria-live="polite">
                  <strong>
                    Page {currentPage + 1} of {pageCount}
                  </strong>
                  <span> · {total} results</span>
                </p>
                <div className="pager-controls">
                  <button
                    className="pager-direction pager-previous"
                    type="button"
                    disabled={currentPage === 0}
                    onClick={() => chooseResultPage(currentPage - 1)}
                  >
                    <ChevronLeft size={17} aria-hidden="true" /> Previous
                  </button>
                  <button
                    className="pager-direction pager-next"
                    type="button"
                    disabled={currentPage + 1 === pageCount}
                    onClick={() => chooseResultPage(currentPage + 1)}
                  >
                    Next <ChevronRight size={17} aria-hidden="true" />
                  </button>
                </div>
              </div>
            </nav>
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
