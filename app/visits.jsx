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
      /^\/(account|host|saved|admin|dashboard|reset)/.test(path)
    )
      return;
    try {
      const visitor =
        sessionStorage.getItem("camp-visit") || crypto.randomUUID();
      sessionStorage.setItem("camp-visit", visitor);
      db.rpc("track_event", { visitor, p: { path, event: "page_view" } }).then(
        () => {},
      );
    } catch {}
  }, [path]);
  return null;
}
