"use client";
import { attribution } from "../lib/growth";
import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { db } from "../lib/data";
import { safeSearch } from "../lib/directory";
export default function Visits() {
  const path = usePathname();
  useEffect(() => {
    const last = new WeakMap();
    const guard = (e) => {
      const now = performance.now(),
        form = e.target;
      // Stepped forms submit once per step and guard their own requests.
      if (form.hasAttribute("data-steps")) return;
      if (now - (last.get(form) ?? -Infinity) < 1200) {
        e.preventDefault();
        e.stopImmediatePropagation();
        return;
      }
      last.set(form, now);
    };
    document.addEventListener("submit", guard, true);
    return () => document.removeEventListener("submit", guard, true);
  }, []);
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
      const referrer = attribution();
      const record = (event, details = {}) =>
        db
          .rpc("track_event", {
            visitor,
            p: {
              event,
              path,
              device,
              referrer,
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
