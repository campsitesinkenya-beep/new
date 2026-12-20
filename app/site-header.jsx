"use client";

import { Compass, Heart, House, Map, UserRound } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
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
  const router = useRouter();
  const warm = (href) => {
    if (pathname !== href) router.prefetch(href);
  };
  return (
    <>
      <div className="discover-head" role="banner">
        <Link
          className="discover-logo"
          href="/"
          prefetch={false}
          onMouseEnter={() => warm("/")}
          onFocus={() => warm("/")}
        >
          <img width="42" height="42" src="/SVG/camp-kenya.svg" alt="" />
          Camp Kenya
        </Link>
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
          <Link
            className="discover-host"
            href="/host"
            prefetch={false}
            onMouseEnter={() => warm("/host")}
            onFocus={() => warm("/host")}
          >
            + List your campsite
          </Link>
        </div>
      </div>
      <nav className="discover-nav" aria-label="Quick links">
        {quickLinks.map(([label, url, Icon]) => (
          <Link
            href={url}
            key={url}
            prefetch={false}
            onMouseEnter={() => warm(url)}
            onFocus={() => warm(url)}
            aria-current={pathname === url ? "page" : undefined}
          >
            <Icon size={21} aria-hidden="true" />
            {label}
          </Link>
        ))}
      </nav>
    </>
  );
}
