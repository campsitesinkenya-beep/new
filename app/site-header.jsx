"use client";

import { direction } from "../lib/scroll";
import { picture } from "../lib/pictures";
import { LOGO } from "../lib/brand";
import { useEffect, useRef, useState } from "react";
import {
  ArrowRight,
  ChevronDown,
  Compass,
  Heart,
  House,
  Map,
  Menu,
  Plus,
  Search,
  ShoppingBag,
  UserRound,
  X,
} from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useCount } from "./shop/basket";
import HeaderAccount from "./header-account";
import { CampIcon } from "./icons";
import { guideArt } from "../lib/art";
import {
  counties,
  guides,
  places,
  shortcuts,
  styles,
  topics,
} from "../lib/menu";

const quickLinks = [
  ["Home", "/", House],
  ["Explore", "/campsites", Compass],
  ["Map", "/map", Map],
  ["Saved", "/saved", Heart],
  ["Account", "/account", UserRound],
];

const All = ({ href, children }) => (
  <Link className="menu-all" href={href} prefetch={false}>
    {children} <ArrowRight size={16} aria-hidden="true" />
  </Link>
);
function StyleMenu() {
  return (
    <>
      <div className="menu-styles">
        <h3>Camp your way</h3>
        <ul>
          {styles.map(([name, slug, note]) => (
            <li key={slug}>
              <Link prefetch={false} href={"/camping-types/" + slug}>
                <CampIcon slug={slug} size={22} />
                <span>
                  <b>{name}</b>
                  <small>{note}</small>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
      <div className="menu-list">
        <h3>Popular picks</h3>
        <ul>
          {shortcuts.map(([name, href]) => (
            <li key={href}>
              <Link
                prefetch={false}
                href={href}
                rel={href.includes("?") ? "nofollow" : undefined}
              >
                {name}
              </Link>
            </li>
          ))}
        </ul>
        <All href="/campsites">All campsites</All>
      </div>
      <Link
        className="menu-feature"
        prefetch={false}
        href="/guides/weekend-camping-destinations"
      >
        <img
          {...picture("/county-view-1.webp", "320px")}
          alt=""
          width="640"
          height="424"
          loading="lazy"
        />
        <span>
          <b>Free this weekend?</b>
          <small>Easy camping trips from Nairobi</small>
        </span>
      </Link>
    </>
  );
}
function PlaceMenu() {
  return (
    <>
      <div className="menu-places">
        <h3>Favourite places</h3>
        <ul>
          {places.map(([name, slug, image]) => (
            <li key={slug}>
              <Link prefetch={false} href={"/destinations/" + slug}>
                <img
                  {...picture("/" + image + ".webp", "200px")}
                  alt=""
                  width="320"
                  height="200"
                  loading="lazy"
                />
                <b>{name}</b>
              </Link>
            </li>
          ))}
        </ul>
        <All href="/destinations">All destinations</All>
      </div>
      <div className="menu-list is-wide">
        <h3>Browse by county</h3>
        <ul>
          {counties.map(([name, slug]) => (
            <li key={slug}>
              <Link prefetch={false} href={"/counties/" + slug}>
                {name}
              </Link>
            </li>
          ))}
        </ul>
        <All href="/counties">All 47 counties</All>
      </div>
    </>
  );
}
function GuideMenu() {
  return (
    <>
      <div className="menu-guides">
        <h3>Start here</h3>
        <ul>
          {guides.map(([name, slug]) => (
            <li key={slug}>
              <Link prefetch={false} href={"/guides/" + slug}>
                <img
                  {...picture(guideArt(slug), "240px")}
                  alt=""
                  width="320"
                  height="200"
                  loading="lazy"
                />
                <b>{name}</b>
              </Link>
            </li>
          ))}
        </ul>
      </div>
      <div className="menu-list">
        <h3>By topic</h3>
        <ul>
          {topics.map(([name, slug]) => (
            <li key={slug}>
              <Link prefetch={false} href={"/guides?topic=" + slug}>
                {name}
              </Link>
            </li>
          ))}
        </ul>
        <All href="/guides">All guides</All>
      </div>
    </>
  );
}
const menu = [
  ["Explore", "/campsites", StyleMenu, ["/campsites", "/camping-types"]],
  [
    "Destinations",
    "/destinations",
    PlaceMenu,
    ["/destinations", "/counties", "/constituencies"],
  ],
  ["Map", "/map", null, ["/map"]],
  ["Guides", "/guides", GuideMenu, ["/guides"]],
  ["Shop", "/shop", null, ["/shop"]],
];
// Shows only when there is something in the basket.
function Basket() {
  const count = useCount();
  if (!count) return null;
  return (
    <Link className="header-bag" href="/shop/basket" prefetch={false}>
      <ShoppingBag size={21} aria-hidden="true" />
      <span className="sr-only">Basket</span>
      <b>{count}</b>
    </Link>
  );
}
function SearchBox({ id }) {
  return (
    <form action="/campsites" role="search">
      <input
        id={id}
        type="search"
        name="q"
        aria-label="Search camps across Kenya"
        placeholder="Search camps or places"
      />
      <button type="submit" aria-label="Search">
        <Search size={18} aria-hidden="true" />
      </button>
    </form>
  );
}

function Drawer({ close }) {
  const dialog = useRef(null);
  useEffect(() => {
    dialog.current.showModal();
  }, []);
  return (
    <dialog
      ref={dialog}
      className="menu-drawer"
      aria-label="Menu"
      onClose={close}
      onClick={(e) => {
        if (e.target === dialog.current || e.target.closest("a"))
          dialog.current.close();
      }}
    >
      <div>
        <div className="drawer-head">
          <img width="150" height="41" src={LOGO} alt="Campsites in Kenya" />
          <button
            type="button"
            aria-label="Close menu"
            onClick={() => dialog.current.close()}
          >
            <X size={21} aria-hidden="true" />
          </button>
        </div>
        <SearchBox id="drawer-search" />
        <nav aria-label="All pages">
          {menu.map(([label, href, Panel]) =>
            Panel ? (
              <details key={href} name="site-menu">
                <summary>{label}</summary>
                <div className="drawer-panel">
                  <Panel />
                </div>
              </details>
            ) : (
              <Link key={href} href={href} prefetch={false}>
                {label}
              </Link>
            ),
          )}
          <Link href="/saved" prefetch={false}>
            Saved camps
          </Link>
          <Link href="/claim" prefetch={false}>
            Claim your camp
          </Link>
          <Link href="/pricing" prefetch={false}>
            Listing prices
          </Link>
        </nav>
        <div className="drawer-foot">
          <Link className="btn orange" href="/host" prefetch={false}>
            <Plus size={17} aria-hidden="true" /> List your campsite
          </Link>
          <Link className="btn is-quiet" href="/account" prefetch={false}>
            <UserRound size={17} aria-hidden="true" /> My account
          </Link>
        </div>
      </div>
    </dialog>
  );
}

export default function SiteHeader() {
  const pathname = usePathname();
  const router = useRouter();
  const [open, show] = useState(""),
    [drawer, slide] = useState(false),
    [seen, visit] = useState(pathname),
    timer = useRef(null);
  // A new page closes whatever menu led to it.
  if (seen !== pathname) {
    visit(pathname);
    show("");
  }
  const warm = (href) => {
    if (pathname !== href) router.prefetch(href);
  };
  const current = (href) =>
    href === "/"
      ? pathname === "/"
      : pathname === href || pathname.startsWith(href + "/");
  // A short pause stops menus flashing open as the mouse passes by.
  function plan(value, wait) {
    clearTimeout(timer.current);
    timer.current = setTimeout(() => show(value), wait);
  }
  useEffect(() => () => clearTimeout(timer.current), []);
  // Phones: the styles slide the bars away or back when this changes.
  useEffect(() => {
    const root = document.documentElement;
    let last = scrollY,
      now = "up";
    root.dataset.scroll = now;
    function move() {
      const end = root.scrollHeight - innerHeight;
      const [next, y] = direction(scrollY, last, now, end);
      last = y;
      if (next !== now) root.dataset.scroll = now = next;
    }
    addEventListener("scroll", move, { passive: true });
    return () => removeEventListener("scroll", move);
  }, [pathname]);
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
          <img width="172" height="47" src={LOGO} alt="Campsites in Kenya" />
        </Link>
        <nav
          className="head-links"
          aria-label="Main"
          onKeyDown={(e) => {
            if (e.key !== "Escape" || !open) return;
            show("");
            e.currentTarget
              .querySelector("[data-open] > .head-link > button")
              ?.focus();
          }}
        >
          {menu.map(([label, href, Panel, group]) => (
            <div
              className="head-item"
              key={href}
              data-open={open === href ? "" : undefined}
              onPointerEnter={(e) =>
                e.pointerType === "mouse" &&
                plan(Panel ? href : "", open ? 60 : 130)
              }
              onPointerLeave={(e) => e.pointerType === "mouse" && plan("", 220)}
              onBlur={(e) => {
                if (!e.currentTarget.contains(e.relatedTarget) && open === href)
                  show("");
              }}
            >
              <span
                className="head-link"
                data-current={group.some(current) ? "" : undefined}
              >
                <Link
                  href={href}
                  prefetch={false}
                  onMouseEnter={() => warm(href)}
                  onFocus={() => warm(href)}
                  aria-current={current(href) ? "page" : undefined}
                >
                  {label}
                </Link>
                {Panel && (
                  <button
                    type="button"
                    aria-label={label + " menu"}
                    aria-expanded={open === href}
                    onClick={() => {
                      clearTimeout(timer.current);
                      show(open === href ? "" : href);
                    }}
                  >
                    <ChevronDown size={16} aria-hidden="true" />
                  </button>
                )}
              </span>
              {Panel && (
                <div className="head-panel">
                  <div>
                    <Panel />
                  </div>
                </div>
              )}
            </div>
          ))}
        </nav>
        <SearchBox />
        <div className="header-actions">
          <Basket />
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
          <button
            type="button"
            className="menu-button"
            aria-label="Open menu"
            aria-haspopup="dialog"
            onClick={() => slide(true)}
          >
            <Menu size={21} aria-hidden="true" />
          </button>
        </div>
      </div>
      {drawer && <Drawer close={() => slide(false)} />}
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
