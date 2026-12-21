"use client";

import { useEffect, useState } from "react";
import { Bell, ChevronDown, UserRound } from "lucide-react";
import { withAccount } from "../lib/session";

export default function HeaderAccount() {
  const [user, setUser] = useState(null);
  const [db, connect] = useState(null);
  const [details, setDetails] = useState(null);

  useEffect(() => {
    return withAccount((client) => {
      const { data } = client.auth.onAuthStateChange((_, session) => {
        const next = session?.user ?? null;
        connect(() => client);
        setUser((current) => (current?.id === next?.id ? current : next));
      });
      return () => data.subscription.unsubscribe();
    });
  }, []);

  useEffect(() => {
    if (!user || !db) return;
    const controller = new AbortController();
    Promise.all([
      db
        .from("profiles")
        .select("avatar_url,display_name")
        .eq("id", user.id)
        .abortSignal(controller.signal)
        .maybeSingle(),
      db
        .from("notifications")
        .select("id", { head: true, count: "exact" })
        .eq("user_id", user.id)
        .is("read_at", null)
        .abortSignal(controller.signal),
    ])
      .then(([profile, notices]) => {
        if (!controller.signal.aborted) {
          setDetails({
            id: user.id,
            profile: profile.data,
            unread: notices.count,
          });
        }
      })
      .catch(() => {
        // Keep the account links available if the profile lookup fails.
      });
    return () => controller.abort();
  }, [user, db]);

  if (!user)
    return (
      <a className="header-signin" href="/login">
        Sign in
      </a>
    );

  const current = details?.id === user.id ? details : null;
  const name = current?.profile?.display_name || user.email?.split("@")[0];
  const avatar = current?.profile?.avatar_url;
  return (
    <>
      <a
        className="header-bell"
        href="/account?notifications"
        aria-label={
          current?.unread
            ? `Notifications, ${current.unread} unread`
            : "Notifications"
        }
      >
        <Bell size={21} />
        {!!current?.unread && <i />}
      </a>
      <details className="header-profile">
        <summary aria-label="Account menu">
          <span className="header-avatar">
            {avatar ? (
              <img src={avatar} alt="" referrerPolicy="no-referrer" />
            ) : name ? (
              name[0].toUpperCase()
            ) : (
              <UserRound size={18} />
            )}
          </span>
          <ChevronDown size={15} />
        </summary>
        <div className="header-menu">
          <a href="/account">My account</a>
          <a href="/account?bookings">My bookings</a>
          <a href="/saved">Saved camps</a>
          <a href="/account?listings">My listings</a>
          <a href="/login?listing=1">Link a submitted camp</a>
          <a href="/sign-out">Sign out</a>
        </div>
      </details>
    </>
  );
}
