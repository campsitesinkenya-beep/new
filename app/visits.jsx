"use client";
import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { db } from "../lib/data";
import { safeSearch } from "../lib/directory";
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
      const device =
        innerWidth < 700 ? "Mobile" : innerWidth < 1100 ? "Tablet" : "Desktop";
      const referrer = document.referrer
        ? new URL(document.referrer).hostname
        : null;
      const record = (event, details = {}) =>
        db
          .rpc("track_event", {
            visitor,
            p: {
              event,
              path,
              device,
              referrer: referrer === location.hostname ? "Internal" : referrer,
              ...details,
            },
          })
          .then(() => {});
      record("page_view");
      let camp = null,
        tracked = false;
      function inspect() {
        const id = document.querySelector("[data-campsite]")?.dataset.campsite;
        if (id && !camp) {
          camp = id;
          record("campsite_view", { campsite_id: id });
        }
        const count = document.querySelector("[data-results]")?.dataset.results;
        const term = safeSearch(new URLSearchParams(location.search).get("q"));
        if (term && count != null && !tracked) {
          tracked = true;
          record("search", { term, results: Number(count) });
        }
      }
      inspect();
      const observer = new MutationObserver(inspect);
      if (
        (!camp && path.startsWith("/campsites/")) ||
        (!tracked && ["/map", "/campsites"].includes(path))
      )
        observer.observe(document.body, { subtree: true, childList: true });
      function click(e) {
        const t = e.target.closest("[data-event]");
        if (t) record(t.dataset.event, { campsite_id: camp });
      }
      document.addEventListener("click", click);
      return () => {
        observer.disconnect();
        document.removeEventListener("click", click);
      };
    } catch {}
  }, [path]);
  return null;
}
