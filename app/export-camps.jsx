"use client";
import { useEffect, useState } from "react";
import { Download } from "lucide-react";
import { db, read, today } from "../lib/data";
import { toCsv } from "../lib/csv";

const names = (list) => (list || []).map((x) => x.name).join(", ");
const yes = (value) => (value === true ? "Yes" : value === false ? "No" : "");
const site = "https://www.campsitesinkenya.co.ke/campsites/";
const columns = [
  ["Name", (c) => c.name],
  ["Status", (c) => c.status],
  ["Page", (c) => (c.status === "published" ? site + c.slug : "")],
  ["County", (c) => c.county],
  ["Town", (c) => c.town],
  ["Address", (c) => c.address],
  ["Nearest destination", (c) => c.destination?.name],
  ["Latitude", (c) => c.lat],
  ["Longitude", (c) => c.lng],
  ["Phone", (c) => c.phone],
  ["WhatsApp", (c) => c.whatsapp],
  ["Public email", (c) => c.public_email],
  ["Website", (c) => c.website],
  ["Camping styles", (c) => names(c.categories)],
  ["Facilities", (c) => names(c.amenities)],
  ["Activities", (c) => names(c.activities)],
  ["Price from", (c) => c.price_from],
  ["Price unit", (c) => c.price_unit],
  ["Largest group", (c) => c.max_guests],
  ["Family friendly", (c) => yes(c.family_friendly)],
  ["Pets allowed", (c) => yes(c.pets_allowed)],
  ["Verified", (c) => yes(c.verified)],
  ["Has an owner account", (c) => yes(Boolean(c.owner_id))],
  ["Summary", (c) => c.summary],
  ["Description", (c) => c.description],
  ["Published", (c) => c.published_at?.slice(0, 10)],
  ["Last updated", (c) => c.updated_at?.slice(0, 10)],
];
async function every(table, fields) {
  const rows = [];
  for (let from = 0; ; from += 500) {
    const batch = await read(
      db
        .from(table)
        .select(fields)
        .order("id")
        .range(from, from + 499),
    );
    rows.push(...batch);
    if (batch.length < 500) return rows;
  }
}
async function collect() {
  const [cards, details] = await Promise.all([
    every("campsite_cards", "*"),
    every(
      "campsites",
      "id,address,phone,whatsapp,public_email,website,description",
    ),
  ]);
  const extra = new Map(details.map((x) => [x.id, x]));
  return cards
    .map((c) => ({ ...c, ...extra.get(c.id) }))
    .sort((a, b) => a.name.localeCompare(b.name));
}
export default function ExportCamps() {
  const [camps, set] = useState(null),
    [error, say] = useState(""),
    [scope, choose] = useState("published"),
    [county, pick] = useState("");
  useEffect(() => {
    collect()
      .then(set)
      .catch((e) => say(e.message));
  }, []);
  if (error)
    return (
      <p className="field-error" role="alert">
        The camps could not load. {error}
      </p>
    );
  if (!camps) return <p role="status">Loading camps…</p>;
  const counties = [
    ...new Set(camps.map((c) => c.county).filter(Boolean)),
  ].sort();
  const rows = camps.filter(
    (c) =>
      (scope === "all" || c.status === scope) &&
      (!county || c.county === county),
  );
  function save() {
    const url = URL.createObjectURL(
      new Blob([toCsv(columns, rows)], { type: "text/csv;charset=utf-8" }),
    );
    const a = document.createElement("a");
    a.href = url;
    a.download =
      ["campsites-in-kenya", scope, county.toLowerCase(), today()]
        .filter(Boolean)
        .join("-")
        .replace(/[^a-z0-9-]+/g, "-") + ".csv";
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  return (
    <div className="management export-camps">
      <p>
        Download camps as a CSV file for Excel or Google Sheets, with contacts,
        location, facilities and descriptions.
      </p>
      <div className="fields">
        <label>
          Which camps
          <select value={scope} onChange={(e) => choose(e.target.value)}>
            <option value="published">Listed on the site</option>
            <option value="pending">Waiting for approval</option>
            <option value="all">Every camp</option>
          </select>
        </label>
        <label>
          County
          <select value={county} onChange={(e) => pick(e.target.value)}>
            <option value="">All counties</option>
            {counties.map((x) => (
              <option key={x}>{x}</option>
            ))}
          </select>
        </label>
      </div>
      <button className="btn" disabled={!rows.length} onClick={save}>
        <Download size={18} aria-hidden="true" /> Download {rows.length}{" "}
        {rows.length === 1 ? "camp" : "camps"}
      </button>
      <div className="scroll">
        <table>
          <thead>
            <tr>
              {["Campsite", "County", "Phone", "Status"].map((x) => (
                <th key={x}>{x}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.slice(0, 8).map((c) => (
              <tr key={c.id}>
                <td>{c.name}</td>
                <td>{c.county}</td>
                <td>{c.phone || "None"}</td>
                <td>{c.status}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {rows.length > 8 && <small>Showing the first 8.</small>}
    </div>
  );
}
