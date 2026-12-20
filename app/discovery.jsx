import Link from "next/link";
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
export function Menu({ home }) {
  return (
    <aside className="discover-menu">
      {links.map(([label, url, Icon]) => (
        <Link
          prefetch={false}
          href={url}
          key={url}
          aria-current={url === "/" ? "page" : undefined}
        >
          <Icon size={19} />
          {label}
        </Link>
      ))}
      {home.show_categories !== false && (
        <>
          <h3>Camping styles</h3>
          {styles.map(([label, slug, Icon]) => (
            <Link prefetch={false} href={"/camping-types/" + slug} key={slug}>
              <Icon size={19} />
              {label}
            </Link>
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
          <Link prefetch={false} href="/host">
            Get started →
          </Link>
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
        <Link prefetch={false} href="/destinations">
          See all →
        </Link>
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
          <Link prefetch={false} key={url} href={url}>
            <img alt="" width="76" height="76" src={"/" + image + ".webp"} />
            {label}
          </Link>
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
        <Link prefetch={false} href={url} key={url}>
          {label}
          <ArrowUpRight size={16} />
        </Link>
      ))}
    </section>
  );
}
