import HeaderAccount from "./header-account";
import {
  House,
  Compass,
  Map,
  MapPin,
  BookOpen,
  UserRound,
  Tent,
  Waves,
  TreePalm,
  Mountain,
  ArrowUpRight,
  Heart,
} from "lucide-react";
const links = [
  ["Home", "/", House],
  ["Explore", "/campsites", Compass],
  ["Camp map", "/map", Map],
  ["Destinations", "/destinations", MapPin],
  ["Counties", "/counties", Tent],
  ["Travel guides", "/guides", BookOpen],
  ["My account", "/account", UserRound],
];
const styles = [
  ["Glamping", "glamping", Tent],
  ["Lakeside", "lakeside-camping", Waves],
  ["Beach camps", "beach-camping", TreePalm],
  ["Mountains", "mountain-camping", Mountain],
];
export function DiscoveryHeader({ home = false }) {
  return (
    <>
      <div className="discover-head">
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
          <button>Search</button>
        </form>
        <div className="header-actions">
          <HeaderAccount />
          <a className="discover-host" href="/host">
            + List your campsite
          </a>
        </div>
      </div>
      <nav className="discover-nav" aria-label="Quick links">
        {[
          links[0],
          links[1],
          links[2],
          ["Saved", "/saved", Heart],
          links[6],
        ].map(([label, url, Icon]) => (
          <a
            href={url}
            key={url}
            aria-current={home && url === "/" ? "page" : undefined}
          >
            <Icon size={21} />
            {label === "Camp map"
              ? "Map"
              : label === "My account"
                ? "Account"
                : label}
          </a>
        ))}
      </nav>
    </>
  );
}
export function Menu({ home }) {
  return (
    <aside className="discover-menu">
      {links.map(([label, url, Icon]) => (
        <a href={url} key={url} aria-current={url === "/" ? "page" : undefined}>
          <Icon size={19} />
          {label}
        </a>
      ))}
      {home.show_categories !== false && (
        <>
          <h3>Camping styles</h3>
          {styles.map(([label, slug, Icon]) => (
            <a href={"/camping-types/" + slug} key={slug}>
              <Icon size={19} />
              {label}
            </a>
          ))}
        </>
      )}
      {home.show_host !== false && (
        <section>
          <strong>{home.host_title || "Own a campsite?"}</strong>
          <p>
            {home.host_text ||
              "Share your outdoor space with campers across Kenya."}
          </p>
          <a href="/host">Get started →</a>
        </section>
      )}
    </aside>
  );
}
export function Stories() {
  return (
    <>
      <div className="discover-title">
        <h2>Explore destinations</h2>
        <a href="/destinations">See all →</a>
      </div>
      <div className="discover-stories">
        {[
          ["Naivasha", "/destinations/naivasha", "county-view-1"],
          ["Diani", "/destinations/diani", "county-view-3"],
          ["Maasai Mara", "/destinations/maasai-mara", "county-view-0"],
          ["Nanyuki", "/destinations/nanyuki", "county-view-2"],
          ["Embu", "/counties/embu", "sagana"],
          ["Amboseli", "/destinations/amboseli", "sunset"],
        ].map(([label, url, image]) => (
          <a key={url} href={url}>
            <img alt="" width="76" height="76" src={"/" + image + ".webp"} />
            {label}
          </a>
        ))}
      </div>
    </>
  );
}
export function Popular() {
  return (
    <section className="panel discover-popular">
      <h3>Popular searches</h3>
      {[
        ["Camps near Nairobi", "/destinations/nairobi"],
        ["Budget camping", "/camping-types/budget-camping"],
        ["Family camping", "/camping-types/family-camping"],
        ["Luxury camping", "/camping-types/luxury-camping"],
      ].map(([label, url]) => (
        <a href={url} key={url}>
          {label}
          <ArrowUpRight size={16} />
        </a>
      ))}
    </section>
  );
}
