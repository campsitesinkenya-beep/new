"use client";
import { useEffect, useState } from "react";
import { db, read } from "../lib/data";
import { DeviceSaves, syncSaved } from "./saved";
import SignIn from "./sign-in";
import Workspace from "./workspace";

export default function Dashboard({ page, tab }) {
  const [state, set] = useState(null);
  useEffect(() => {
    async function load() {
      const user = (await db.auth.getUser()).data.user;
      if (!user) return set({});
      await syncSaved(user);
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
              .select("id,title,body,link,read_at,created_at")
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
      const claims = pending
        ? (
            await read(
              db.from("listing_claims").select("id").eq("status", "pending"),
            )
          ).length
        : 0;
      set({
        user,
        profile,
        saved,
        bookings,
        owned,
        pending,
        claims,
        notices,
        role: pending
          ? "Admin"
          : owned.length || roles.some((r) => r.role === "owner")
            ? "Owner"
            : "Camper",
      });
    }
    load().catch((err) => set({ error: err.message }));
  }, [page]);
  if (!state) return <p role="status">Loading account…</p>;
  if (state.error) return <p>{state.error}</p>;
  if (!state.user && page === "saved") return <DeviceSaves />;
  if (!state.user)
    return (
      <div className="sign-in-page">
        <SignIn />
        <div className="sign-in-art">
          <p>Save camps, plan trips and keep every booking in one place.</p>
        </div>
      </div>
    );
  return <Workspace data={state} page={tab || page} />;
}
