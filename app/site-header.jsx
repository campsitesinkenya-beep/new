"use client";

import { Compass, Heart, House, Map, UserRound } from "lucide-react";
import { usePathname } from "next/navigation";
import HeaderAccount from "./header-account";

const quickLinks = [
  ["Home", "/", House],
  ["Explore", "/campsites", Compass],
  ["Map", "/map", Map],
  ["Saved", "/saved", Heart],
  ["Account", "/account", UserRound],
];

export default function SiteHeader() {
  const pathname = usePathname();
  return (
    <>
      <div className="discover-head" role="banner">
        <a className="discover-logo" href="/">
          <img width="42" height="42" src="/SVG/camp-kenya.svg" alt="" />
          Camp Kenya
        </a>
        <form action="/campsites" role="search">
          <input
            type="search"
            name="q"
            aria-label="Search camps across Kenya"
            placeholder="Search camps or destinations…"
          />
          <button type="submit">Search</button>
        </form>
        <div className="header-actions">
          <HeaderAccount />
          <a className="discover-host" href="/host">
            + List your campsite
          </a>
        </div>
      </div>
      <nav className="discover-nav" aria-label="Quick links">
        {quickLinks.map(([label, url, Icon]) => (
          <a
            href={url}
            key={url}
            aria-current={pathname === url ? "page" : undefined}
          >
            <Icon size={21} aria-hidden="true" />
            {label}
          </a>
        ))}
      </nav>
    </>
  );
}
