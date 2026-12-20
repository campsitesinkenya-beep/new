"use client";
import Revenue from "./revenue";
import { useEffect, useState } from "react";
import { db, read, today } from "../lib/data";
export default function Insights() {
  const [days, range] = useState(30),
    [metric, select] = useState("views"),
    [report, set] = useState(null);
  useEffect(() => {
    let active = true;
    const d2 = today(),
      d1 = new Date(Date.parse(d2) - (days - 1) * 86400000)
        .toISOString()
        .slice(0, 10);
    read(db.rpc("admin_overview", { d1, d2 }))
      .then((r) => {
        if (active) set({ ...r, days });
      })
      .catch((e) => {
        if (active) set({ days, error: e.message });
      });
    return () => {
      active = false;
    };
  }, [days]);
  return (
    <div className="insights">
      <div className="line">
        <h3>Website activity</h3>
        <div>
          {[7, 30, 90].map((n) => (
            <button key={n} aria-pressed={days === n} onClick={() => range(n)}>
              {n} days
            </button>
          ))}
        </div>
      </div>
      <Revenue days={days} />
      {report?.days !== days ? (
        <p>Loading activity…</p>
      ) : report.error ? (
        <p>{report.error}</p>
      ) : (
        <>
          <div className="facts">
            {Object.entries(report)
              .filter(([, v]) => typeof v === "number")
              .map(([k, v]) => (
                <div key={k}>
                  {k.replaceAll("_", " ")}
                  <strong>{v}</strong>
                </div>
              ))}
          </div>
          <div className="line">
            <h3>Daily activity</h3>
            <select
              aria-label="Chart metric"
              value={metric}
              onChange={(e) => select(e.target.value)}
            >
              {["views", "visitors", "bookings"].map((m) => (
                <option key={m}>{m}</option>
              ))}
            </select>
          </div>
          <div className="bars">
            {report.trend.map((r, i) => (
              <div key={r.day} title={r.day + " · " + r[metric] + " " + metric}>
                <div
                  style={{
                    height:
                      (100 * r[metric]) /
                        Math.max(1, ...report.trend.map((x) => x[metric])) +
                      "%",
                  }}
                />
                {i % Math.ceil(days / 6) === 0 && (
                  <small>{r.day.slice(5)}</small>
                )}
              </div>
            ))}
            {!report.trend.some((r) => r[metric]) && (
              <span>No activity in this period</span>
            )}
          </div>
          <details>
            <summary>Daily figures · Nairobi time</summary>
            {report.trend.map((r) => (
              <div key={r.day} className="line">
                {r.day}
                <b>
                  {r[metric]} {metric}
                </b>
              </div>
            ))}
          </details>
          <div className="rankings">
            {Object.entries({
              top_camps: "Campsite views",
              top_destinations: "Destination views",
              top_categories: "Camping type views",
              searches: "Search terms",
              empty_searches: "Searches with no results",
              devices: "Visitor devices",
              sources: "Traffic sources",
              top_saved: "Most saved · all time",
              by_county: "Published stays by county",
            }).map(([key, title]) => (
              <section key={key}>
                <h3>{title}</h3>
                {report[key]?.length ? (
                  report[key].map((x, i) => (
                    <div className="entry line" key={i}>
                      {x.slug ? (
                        <a href={"/campsites/" + x.slug}>{x.name}</a>
                      ) : (
                        x.name
                      )}
                      <strong>{x.n}</strong>
                    </div>
                  ))
                ) : (
                  <p>No data yet</p>
                )}
              </section>
            ))}
          </div>
          <h3>Current totals</h3>
          <div className="facts">
            {Object.entries(report.counts).map(([k, v]) => (
              <div key={k}>
                {k.replaceAll("_", " ")}
                <strong>{v}</strong>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
