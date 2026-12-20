"use client";
import { useEffect, useState } from "react";
import { ChevronLeft, ChevronRight, ArrowRight } from "lucide-react";
import { monthDates } from "../lib/calendar";
import { stayRange, estimate } from "../lib/members";
import { db, read, today } from "../lib/data";
import { Submit } from "./actions";
const format = (d, options = { day: "numeric", month: "short" }) =>
  new Date(d).toLocaleDateString("en-GB", { ...options, timeZone: "UTC" });
export default function StayCalendar({ camp, units, prices, p }) {
  const now = today(),
    initial =
      /^\d{4}-\d\d-\d\d$/.test(p.checkin) &&
      p.checkin >= now &&
      Number.isFinite(Date.parse(p.checkin)) &&
      new Date(p.checkin).toISOString().slice(0, 10) === p.checkin &&
      Date.parse(p.checkin) - Date.parse(now) < 365 * 86400000
        ? p.checkin
        : "";
  const [start, from] = useState(initial),
    [end, to] = useState(
      initial &&
        typeof p.checkout === "string" &&
        p.checkout > initial &&
        Number.isFinite(Date.parse(p.checkout))
        ? p.checkout
        : "",
    ),
    [month, view] = useState((initial || now).slice(0, 7)),
    [unit, choose] = useState(units[0]?.id || ""),
    [adults, setAdults] = useState(
      Math.max(1, Math.min(200, Number(p.guests) || 2)),
    ),
    [kids, setKids] = useState(0),
    [step, go] = useState(1),
    [loaded, load] = useState(null),
    [error, say] = useState("");
  const guests = adults + kids,
    room = units.find((u) => u.id === unit),
    key = [camp.id, unit, guests].join("/");
  useEffect(() => {
    let active = true;
    read(
      db.rpc("ck_calendar", {
        camp: camp.id,
        room: unit || null,
        party: guests,
      }),
    )
      .then((data) => {
        if (active) load({ key, data });
      })
      .catch(() => {
        if (active) load({ key, error: true });
      });
    return () => {
      active = false;
    };
  }, [camp.id, unit, guests, key]);
  const days = loaded?.key === key ? loaded.data || {} : {},
    n = stayRange(start, end, days),
    dates = monthDates(month),
    last = Object.keys(days).sort().at(-1);
  function move(delta) {
    const d = new Date(month + "-01");
    d.setUTCMonth(d.getUTCMonth() + delta);
    view(d.toISOString().slice(0, 7));
  }
  function pick(d) {
    say("");
    if (!start || end || d <= start) {
      if (days[d] === "blocked") return;
      from(d);
      to("");
    } else if (stayRange(start, d, days)) to(d);
    else say("Choose up to 60 nights without blocked dates.");
  }
  const next = Object.keys(days)
    .filter(
      (d) => ["available", "limited"].includes(days[d]) && d.startsWith(month),
    )
    .sort()
    .slice(0, 4);
  return (
    <section id="dates" className="stay-calendar">
      <div>
        <div className="stay-steps">
          {["Dates", "Your details", "Request"].map((x, i) => (
            <span key={x} className={step === i + 1 ? "active" : ""}>
              {i + 1} · {x}
            </span>
          ))}
        </div>
        {step === 1 ? (
          <section className="stay-box">
            <h2>{start && !end ? "Choose check-out" : "Choose your stay"}</h2>
            <p>
              Pick your arrival and departure dates. A plain date needs host
              confirmation.
            </p>
            <div className="stay-inputs">
              {units.length > 0 && (
                <label>
                  Accommodation
                  <select value={unit} onChange={(e) => choose(e.target.value)}>
                    {units.map((u) => (
                      <option key={u.id} value={u.id}>
                        {u.name}
                      </option>
                    ))}
                  </select>
                </label>
              )}
              {[
                ["Adults", adults, setAdults, 1],
                ["Children", kids, setKids, 0],
              ].map(([label, v, set, min]) => (
                <label key={label}>
                  {label}
                  <input
                    type="number"
                    min={min}
                    max="200"
                    value={v}
                    onChange={(e) =>
                      set(
                        Math.max(
                          min,
                          Math.min(200, Math.floor(+e.target.value)),
                        ),
                      )
                    }
                  />
                </label>
              ))}
            </div>
            <div className="stay-month">
              <div className="stay-nav">
                <button
                  aria-label="Previous month"
                  disabled={month <= now.slice(0, 7)}
                  onClick={() => move(-1)}
                >
                  <ChevronLeft />
                </button>
                <b>
                  {format(month + "-01", { month: "long", year: "numeric" })}
                </b>
                <button
                  aria-label="Next month"
                  disabled={!last || month >= last.slice(0, 7)}
                  onClick={() => move(1)}
                >
                  <ChevronRight />
                </button>
              </div>
              <div className="stay-grid">
                {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((d) => (
                  <small key={d}>{d}</small>
                ))}
                {dates.map((d, i) => {
                  const status = days[d],
                    out =
                      start && !end && d > start && stayRange(start, d, days);
                  return (
                    <button
                      key={d}
                      style={
                        !i
                          ? {
                              gridColumnStart:
                                ((new Date(d).getUTCDay() + 6) % 7) + 1,
                            }
                          : undefined
                      }
                      disabled={
                        !status || d < now || (status === "blocked" && !out)
                      }
                      aria-label={
                        d +
                        " " +
                        (status || "unavailable") +
                        (out && status === "blocked" ? " departure only" : "")
                      }
                      aria-pressed={d === start || d === end}
                      className={
                        (status || "") +
                        " " +
                        (d > start && d < end ? "between" : "")
                      }
                      onClick={() => pick(d)}
                    >
                      {Number(d.slice(-2))}
                      <i />
                    </button>
                  );
                })}
              </div>
              <div className="stay-legend">
                <span>🟢 Available</span>
                <span>🟠 Limited</span>
                <span>⚪ Sold out or blocked</span>
              </div>
            </div>
            <p role="status">
              {loaded?.key !== key
                ? "Checking dates…"
                : loaded.error
                  ? "Availability could not load. Refresh to retry."
                  : error ||
                    (end && !n ? "Choose new dates for this group." : "")}
            </p>
            <div className="stay-options">
              {next.map((d) => (
                <button
                  key={d}
                  onClick={() => {
                    from(d);
                    to("");
                  }}
                >
                  {format(d)} · {days[d]}
                </button>
              ))}
            </div>
          </section>
        ) : (
          <section className="stay-box">
            {step === 2 && (
              <button onClick={() => go(1)}>← Change dates</button>
            )}
            <h2>{step === 2 ? "Your details" : "Your request"}</h2>
            <Submit
              kind="booking"
              id={camp.id}
              fixed={{
                check_in: start,
                check_out: end,
                adults,
                children: kids,
                ...(unit ? { accommodation_type_id: unit } : {}),
              }}
              onIssued={() => go(3)}
              label="Send booking request"
            />
          </section>
        )}
      </div>
      <aside className="stay-box stay-summary">
        {camp.image?.url ? (
          <img
            loading="lazy"
            decoding="async"
            src={camp.image.url}
            alt={camp.image.alt || camp.name}
          />
        ) : (
          <div className="art pic0">
            <small>Illustration</small>
          </div>
        )}
        <h2>{camp.name}</h2>
        <p>
          {camp.county} · {n} nights
        </p>
        {[
          ["Arrival", start ? format(start) : "Select date"],
          ["Departure", n ? format(end) : "Select date"],
          ["Option", room?.name || "Campsite"],
          ["Guests", guests],
          ["Estimated total", estimate(prices, unit, guests, n) || "Ask host"],
        ].map(([k, v]) => (
          <div key={k}>
            <span>{k}</span>
            <strong>{v}</strong>
          </div>
        ))}
        {step === 1 && (
          <button className="btn" disabled={!n} onClick={() => go(2)}>
            Continue to details <ArrowRight size={18} />
          </button>
        )}
        <small>
          No payment here. The host confirms your stay, final rate and any
          deposit.
        </small>
      </aside>
    </section>
  );
}
