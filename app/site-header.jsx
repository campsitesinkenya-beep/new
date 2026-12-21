"use client";

import {
  Compass,
  Heart,
  House,
  Map,
  Plus,
  Search,
  UserRound,
} from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import HeaderAccount from "./header-account";

const mainLinks = [
  ["Explore", "/campsites"],
  ["Map", "/map"],
  ["Destinations", "/destinations"],
  ["Counties", "/counties"],
  ["Guides", "/guides"],
];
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
  const current = (href) =>
    href === "/"
      ? pathname === "/"
      : pathname === href || pathname.startsWith(href + "/");
  return (
    <>
      <div className="discover-head" role="banner">
        <Link
          className="site-logo"
          href="/"
          prefetch={false}
          onMouseEnter={() => warm("/")}
          onFocus={() => warm("/")}
        >
          <img
            width="172"
            height="47"
            src="/brand/campsites-in-kenya.svg"
            alt="Campsites in Kenya"
          />
        </Link>
        <nav className="head-links" aria-label="Main">
          {mainLinks.map(([label, url]) => (
            <Link
              href={url}
              key={url}
              prefetch={false}
              onMouseEnter={() => warm(url)}
              onFocus={() => warm(url)}
              aria-current={current(url) ? "page" : undefined}
            >
              {label}
            </Link>
          ))}
        </nav>
        <form action="/campsites" role="search">
          <input
            type="search"
            name="q"
            aria-label="Search camps across Kenya"
            placeholder="Search camps or places"
          />
          <button type="submit" aria-label="Search">
            <Search size={18} aria-hidden="true" />
          </button>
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
            <Plus size={17} aria-hidden="true" />
            <span>
              List <i>your </i>campsite
            </span>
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
            aria-current={current(url) ? "page" : undefined}
          >
            <Icon size={21} aria-hidden="true" />
            {label}
          </Link>
        ))}
      </nav>
    </>
  );
}
