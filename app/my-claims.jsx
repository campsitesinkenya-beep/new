"use client";
import { useEffect, useState } from "react";
import { db, read } from "../lib/data";
import { claimPath } from "../lib/claims";

const words = {
  pending: "We are checking",
  approved: "Approved",
  rejected: "Turned down",
};
// What happened to the camps this person asked to manage.
export default function MyClaims({ user, owned }) {
  const [rows, set] = useState([]);
  useEffect(() => {
    let live = true;
    read(
      db
        .from("listing_claims")
        .select(
          "id,status,admin_note,created_at,campsite_id,campsites(name,slug)",
        )
        .eq("user_id", user.id)
        .order("created_at", { ascending: false }),
    )
      .then((next) => live && set(next))
      .catch(() => {});
    return () => {
      live = false;
    };
  }, [user.id]);
  // Only the newest request for each camp, and not the camps they now have.
  const list = rows.filter(
    (r, i) =>
      rows.findIndex((x) => x.campsite_id === r.campsite_id) === i &&
      r.status !== "approved" &&
      !owned.some((c) => c.id === r.campsite_id),
  );
  if (!list.length) return null;
  return (
    <div className="management my-claims">
      <h3>Camps you asked to manage</h3>
      {list.map((r) => (
        <div className="entry" key={r.id}>
          <strong>{r.campsites?.name || "A camp"}</strong>{" "}
          <mark className={r.status}>{words[r.status]}</mark>
          <p>
            {r.status === "pending"
              ? "You will see the answer here."
              : r.admin_note || "We could not tell that the camp is yours."}
          </p>
          {r.status === "rejected" && r.campsites?.slug && (
            <a href={claimPath(r.campsites.slug)}>Send better proof →</a>
          )}
        </div>
      ))}
    </div>
  );
}
