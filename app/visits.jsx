"use client";
import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { db } from "../lib/data";
export default function Visits() {
  const path = usePathname();
  useEffect(() => {
    if (
      !path ||
      navigator.doNotTrack === "1" ||
      navigator.globalPrivacyControl ||
      /^\/(account|host|saved|admin|dashboard|reset|trips|track)/.test(path)
    )
      return;
    try {
      if (localStorage.getItem("camp-privacy") === "off") return;
      const visitor =
        sessionStorage.getItem("camp-visit") || crypto.randomUUID();
      sessionStorage.setItem("camp-visit", visitor);
      db.rpc("track_event", { visitor, p: { path, event: "page_view" } }).then(
        () => {},
      );
      const camp = document.querySelector("[data-campsite]")?.dataset.campsite;
      if (camp) {
        const track = (event) =>
          db
            .rpc("track_event", {
              visitor,
              p: { path, event, campsite_id: camp },
            })
            .then(() => {});
        track("campsite_view");
        const click = (e) => {
          const event = e.target.closest("a[data-event]")?.dataset.event;
          if (event) track(event);
        };
        document.addEventListener("click", click);
        return () => document.removeEventListener("click", click);
      }
    } catch {}
  }, [path]);
  return null;
}
