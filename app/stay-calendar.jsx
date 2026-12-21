"use client";
import { useEffect, useState } from "react";
import {
  ArrowRight,
  Check,
  ChevronLeft,
  ChevronRight,
  Minus,
  Plus,
} from "lucide-react";
import { monthDates } from "../lib/calendar";
import { column, shiftMonth } from "../lib/dates";
import { MonthNav, WeekHead } from "./date-field";
import { stayRange, estimate } from "../lib/members";
import { today } from "../lib/basics";
import { call } from "../lib/session";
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
    call("ck_calendar", {
      camp: camp.id,
      room: unit || null,
      party: guests,
    })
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
  const move = (by) => view(shiftMonth(month, by));
  function pick(d) {
    say("");
    if (!start || end || d <= start) {
      if (days[d] === "blocked") return;
      from(d);
      to("");
    } else if (stayRange(start, d, days)) to(d);
    else say("Choose up to 60 nights that are all free.");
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
            <span
              key={x}
              className={step === i + 1 ? "active" : ""}
              aria-current={step === i + 1 ? "step" : undefined}
            >
              <b>{step > i + 1 ? <Check size={15} /> : i + 1}</b> {x}
              {i < 2 && <ChevronRight size={17} aria-hidden="true" />}
            </span>
          ))}
        </div>
        {step === 1 ? (
          <section className="stay-box">
            <h2>{start && !end ? "Choose check-out" : "Choose your stay"}</h2>
            <p>
              Pick the day you arrive and the day you leave. The host must say
              yes to a plain date.
            </p>
            <div className="stay-inputs">
              {units.length > 0 && (
                <label>
                  Where to sleep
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
                <div className="stay-stepper" key={label}>
                  <span>{label}</span>
                  <button
                    type="button"
                    aria-label={"Fewer " + label.toLowerCase()}
                    disabled={v <= min}
                    onClick={() => set(v - 1)}
                  >
                    <Minus size={17} aria-hidden="true" />
                  </button>
                  <output aria-label={label}>{v}</output>
                  <button
                    type="button"
                    aria-label={"More " + label.toLowerCase()}
                    disabled={v >= 200}
                    onClick={() => set(v + 1)}
                  >
                    <Plus size={17} aria-hidden="true" />
                  </button>
                </div>
              ))}
            </div>
            <div className="stay-month">
              <MonthNav
                month={month}
                move={move}
                first={now.slice(0, 7)}
                last={last?.slice(0, 7) || month}
              />
              <div className="stay-grid">
                <WeekHead />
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
                              gridColumnStart: column(d),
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
                      className={status}
                      data-edge={
                        end && d === start
                          ? "start"
                          : end && d === end
                            ? "end"
                            : undefined
                      }
                      data-between={d > start && d < end ? "" : undefined}
                      data-today={d === now ? "" : undefined}
                      onClick={() => pick(d)}
                    >
                      {Number(d.slice(-2))}
                      <i />
                    </button>
                  );
                })}
              </div>
              <div className="stay-legend">
                <span data-day="open">Available</span>
                <span data-day="few">Limited</span>
                <span data-day="full">Sold out or blocked</span>
              </div>
            </div>
            <p role="status">
              {loaded?.key !== key
                ? "Checking dates…"
                : loaded.error
                  ? "We could not load the dates. Refresh the page to try again."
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
              <button className="stay-back" onClick={() => go(1)}>
                <ChevronLeft size={18} aria-hidden="true" /> Change dates
              </button>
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
        <h2>{camp.name}</h2>
        <p>
          {camp.county}
          {n > 0 && " · " + n + (n === 1 ? " night" : " nights")}
        </p>
        {[
          ["Arrival", start ? format(start) : "Select date"],
          ["Departure", n ? format(end) : "Select date"],
          ["Option", room?.name || "Campsite"],
          ["Guests", guests],
          ["About how much", estimate(prices, unit, guests, n) || "Ask host"],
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
          You do not pay here. The host will tell you if there is space, the
          final price and any deposit.
        </small>
      </aside>
    </section>
  );
}
