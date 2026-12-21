import AccountScreen from "../account-screen";
import { MailOpen } from "lucide-react";
import Link from "next/link";
import Pagination from "../pagination";
import { pageOffset, PAGE_SIZE } from "../../lib/pagination";
import { CountyFilters, CountySort } from "../county-controls";
import Destinations from "../destination-directory";
import { List, Map as MapIcon, SearchX, X } from "lucide-react";
import HostLanding from "../host-landing";
import { Menu, Stories, Popular } from "../discovery";
import { Counties, County } from "../counties";
import Essentials from "../essentials";
import { MapView } from "../kenya-map";
import { hasMapLocation } from "../../lib/map-location";
import Breadcrumbs from "../breadcrumbs";
import { Gallery, ShareCamp, AvailabilityBar } from "../camp-media";
import {
  Kayak,
  Waves,
  WavesLadder,
  Mountain,
  Trees,
  Tent,
  Check,
  Navigation,
  CalendarDays,
  BadgeCheck,
  TentTree,
  UsersRound,
  TreePalm,
  Truck,
  Tag,
  Phone,
  Mail,
  Globe,
} from "lucide-react";
import { endpoint } from "../../lib/public-config";
import StayCalendar from "../stay-calendar";
import { CampLinks, AreaLinks, GuideText } from "../linked";
import { cache } from "react";
import {
  groups,
  origin,
  available,
  canonicalPath,
  jsonLd,
} from "../../lib/seo";
import Groups from "../groups";
import { mailLink } from "../../lib/directory";
import { Claim } from "../actions";
import Tracking from "../tracking";
import { whatsappNumber } from "../../lib/stays";
import { notFound, redirect } from "next/navigation";
import {
  db,
  read,
  search,
  artwork,
  categories,
  slugs,
  filters,
} from "../../lib/data";
import { Finder, Nearby, Save, Submit, Dashboard } from "../actions";
import { MapPin, ArrowRight, Compass, Star } from "lucide-react";
export const dynamic = "force-dynamic";
const sections = {
  "camping-types": ["camping_categories", "type"],
  destinations: ["destinations", "destination"],
  counties: ["counties", "county"],
  constituencies: ["constituencies", "constituency"],
};
const labels = {
  campsites: "Explore campsites",
  guides: "Camping guides",
  host: "List your campsite",
  map: "Campsite map",
  saved: "Saved campsites",
  account: "My account",
  reset: "Choose a password",
  login: "Sign in",
  register: "Create an account",
  "sign-out": "Sign out",
  "forgot-password": "Reset password",

  "camping-types": "Camping types",
  destinations: "Destinations",
  counties: "Counties",
  constituencies: "Constituencies",
};
const facts = cache(async (page, slug) => {
  const path = page
    ? "/" + page + (slug ? "/" + encodeURIComponent(slug) : "")
    : "/";
  const basic = {
    path,
    name: labels[page] || "Camp Kenya",
    description: {
      campsites:
        "Compare Kenyan campsites by location, price, facilities and dates. Contact each camp directly.",
      guides:
        "Plan a camping trip in Kenya with practical guides to costs, packing, safety and destinations.",
      counties:
        "Browse Kenya’s counties to find campsites and explore nearby constituencies.",
      constituencies:
        "Find a constituency in Kenya and check its campsite listings or browse the wider county.",
      destinations:
        "Explore Kenyan camping destinations and compare nearby campsites.",
      "camping-types":
        "Compare camping styles in Kenya, from lakeside stays to safari tents and glamping.",
    }[page],
  };
  if (!slug) return basic;
  const section = sections[page],
    guide = page === "guides",
    camp = page === "campsites";
  if (!section && !guide && !camp) return basic;
  let query = db
    .from(guide ? "articles" : camp ? "campsites" : section[0])
    .select(
      guide
        ? "title,excerpt,seo_title,seo_description,author_name,published_at,updated_at"
        : camp
          ? "name,summary,seo_title,seo_description,counties(name,slug),constituencies(name,slug)"
          : page === "counties"
            ? "name,seo_title,seo_description"
            : "name",
    )
    .eq("slug", slug);
  if (guide || camp) query = query.eq("status", "published");
  const [item, counts] = await Promise.all([
    read(query.maybeSingle()),
    section ? read(db.rpc("facet_counts")) : null,
  ]);
  if (!item) notFound();
  const name = item.title || item.name;
  const title =
    item.seo_title ||
    (section
      ? page === "camping-types"
        ? name + " in Kenya"
        : "Camping in " +
          name +
          (page === "constituencies" ? " Constituency" : "")
      : name);
  return {
    path,
    name,
    title,
    item,
    empty: section && !available(counts, page, slug),
    description:
      item.seo_description ||
      item.excerpt ||
      item.summary ||
      title + ". Compare stays, check facilities and contact camps directly.",
  };
});
export async function generateMetadata({ params, searchParams }) {
  const [page, slug, extra] = (await params).route || [],
    p = await searchParams;
  if (extra || (page && !groups.slice(1).includes(page)))
    return {
      title: labels[page] || "Camp Kenya",
      robots: { index: false, follow: false },
      referrer: "no-referrer",
    };
  const info = await facts(page, slug);
  const base = origin();
  const campingResults =
    (page === "campsites" && !slug) || (slug && sections[page]);
  const hub =
    !slug &&
    ["guides", "destinations", "constituencies", "camping-types"].includes(
      page,
    );
  const offset = campingResults || hub ? pageOffset(p.offset) : 0;
  const filtered =
    (campingResults && Object.keys(filters(p)).length > 0) ||
    (hub && Boolean(p.q || p.kind)) ||
    Boolean(p.offset && !offset && p.offset !== "0");
  let beyond = false;
  if (offset && !filtered) {
    if (campingResults) {
      beyond =
        (await search(slug ? { [sections[page][1]]: slug } : {}, 1, offset))
          .total <= offset;
    } else if (page === "guides") {
      beyond = (await guides()).length <= offset;
    } else {
      const { count, error } = await db
        .from(sections[page][0])
        .select("slug", { head: true, count: "exact" });
      beyond = Boolean(error) || count == null || count <= offset;
    }
  }
  const title =
    (info.title || info.name) +
    (offset ? " – Page " + (1 + offset / PAGE_SIZE) : "");
  return {
    ...(page ? { title, description: info.description } : {}),
    ...(base && page
      ? {
          openGraph: {
            title,
            description: info.description,
            url: base + canonicalPath(info.path, offset),
            images: ["/sunset.webp"],
          },
          twitter: {
            card: "summary_large_image",
            title,
            description: info.description,
            images: ["/sunset.webp"],
          },
        }
      : {}),
    robots: {
      index: Boolean(base && !filtered && !info.empty && !beyond),
      follow: true,
    },
    ...(base && !beyond && !info.empty && !filtered
      ? { alternates: { canonical: base + canonicalPath(info.path, offset) } }
      : {}),
  };
}
async function Trail({ page, slug }) {
  const { path, name, item, description, empty } = await facts(page, slug),
    base = origin();
  const links = [
    ["Home", "/"],
    ...(page ? [[labels[page], "/" + page]] : []),
    ...(item?.counties
      ? [[item.counties.name + " County", "/counties/" + item.counties.slug]]
      : []),
    ...(item?.constituencies
      ? [
          [
            item.constituencies.name + " Constituency",
            "/constituencies/" + item.constituencies.slug,
          ],
        ]
      : []),
    ...(slug ? [[name, path]] : []),
  ];
  const graph = [];
  if (base && !empty) {
    const url = base + path;
    if (page)
      graph.push({
        "@type": "BreadcrumbList",
        itemListElement: links.map(([label, href], i) => ({
          "@type": "ListItem",
          position: i + 1,
          name: label,
          item: base + href,
        })),
      });
    if (!page)
      graph.push(
        {
          "@type": "WebSite",
          url,
          name: "Camp Kenya",
          publisher: { "@id": base + "/#organization" },
        },
        {
          "@id": base + "/#organization",
          "@type": "Organization",
          name: "Camp Kenya",
          url,
          founder: {
            "@type": "Person",
            name: "Blaire Gedi",
            sameAs: "https://x.com/BlaireGedi",
          },
        },
      );
    else if (page === "guides" && slug)
      graph.push({
        "@type": "Article",
        headline: name,
        url,
        description,
        datePublished: item.published_at,
        dateModified: item.updated_at,
        author: item.author_name
          ? {
              "@type": item.author_name.includes("Camp Kenya")
                ? "Organization"
                : "Person",
              name: item.author_name,
            }
          : undefined,
        publisher: {
          "@type": "Organization",
          name: "Camp Kenya",
          url: base + "/",
        },
      });
    else if (page === "campsites" && slug)
      graph.push({ "@type": "Campground", name, url, description });
    else graph.push({ "@type": "CollectionPage", name, url, description });
  }
  return (
    <>
      {page && <Breadcrumbs links={links} />}
      {graph.length > 0 && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: jsonLd({
              "@context": "https://schema.org",
              "@graph": graph,
            }),
          }}
        />
      )}
    </>
  );
}
function Art({ c }) {
  return c.image?.url ? (
    <div className="art">
      <img
        loading="lazy"
        decoding="async"
        className="absolute inset-0 w-full h-full object-cover"
        src={c.image.url}
        alt={
          c.image.illustration
            ? ""
            : c.image.alt || (c.image.area ? "Area near " + c.name : c.name)
        }
      />
      {c.image.illustration && <small>Illustration</small>}
      {c.image.area && <small>Area photo</small>}
    </div>
  ) : (
    <div className={"art pic" + artwork(c)}>
      <small>Illustration</small>
    </div>
  );
}
function Cards({ items, p = {}, countyView = false }) {
  const scenes = [0, 0, 0, 0];
  const dates = new URLSearchParams(
    Object.entries(p).filter(
      ([k, v]) => ["guests", "checkin", "checkout"].includes(k) && v,
    ),
  ).toString();
  return (
    <div className="cards">
      {items.map((c) => {
        const style = artwork(c);
        const variant = countyView && !c.image?.url ? scenes[style]++ % 3 : 2;
        const display =
          variant === 2
            ? c
            : {
                ...c,
                image: {
                  url:
                    (variant === 0 ? "/county-view-" : "/camp-") +
                    style +
                    ".webp",
                  illustration: true,
                },
              };
        return (
          <article className="card" key={c.id}>
            <Save id={c.id} />
            <Link
              prefetch={false}
              href={"/campsites/" + c.slug + (dates ? "?" + dates : "")}
            >
              <Art c={display} />
              <b className="tag">
                {c.categories.find((t) =>
                  /lake|beach|forest|mountain|river/.test(t.slug),
                )?.name ||
                  c.categories[0]?.name ||
                  "Camping"}
              </b>
              <div className="copy">
                <h3>{c.name}</h3>
                {c.verified && (
                  <span className="verified">
                    <BadgeCheck size={16} aria-hidden="true" /> Verified owner
                  </span>
                )}
                <p>
                  <MapPin size={15} />{" "}
                  {[c.town, c.county].filter(Boolean).join(", ")}{" "}
                  {c.distance_km != null && " · " + c.distance_km + " km"}
                </p>
                <p>
                  {c.activities
                    .slice(0, 2)
                    .map((x) => x.name)
                    .join(" · ") || c.destination?.name}
                </p>
                <div className="row">
                  <span>
                    {c.google_rating ? (
                      <>
                        <Star size={16} fill="#ffc14c" /> {c.google_rating}{" "}
                        Google
                      </>
                    ) : c.price_from ? (
                      "From KES " + c.price_from
                    ) : (
                      "Ask for rates"
                    )}
                  </span>
                  <span className="btn orange">
                    View camp <ArrowRight size={15} />
                  </span>
                </div>
              </div>
            </Link>
          </article>
        );
      })}
    </div>
  );
}
const campingIcons = {
  glamping: Tent,
  "lakeside-camping": Waves,
  "safari-tented-camps": TentTree,
  "family-camping": UsersRound,
  "mountain-camping": Mountain,
  "beach-camping": TreePalm,
  "overland-camping": Truck,
  "budget-camping": Tag,
};

function Chips() {
  return (
    <div className="chips">
      {categories.map((label, i) => {
        const slug = slugs[i];
        const Icon = campingIcons[slug];
        return (
          <a href={"/camping-types/" + slug} key={slug}>
            <Icon size={24} aria-hidden="true" />
            {label}
          </a>
        );
      })}
    </div>
  );
}
const topics = [
  [
    "camping-in-naivasha",
    "camping-in-maasai-mara",
    "best-camping-sites-in-kenya",
    "best-time-to-go-camping-in-kenya",
  ],
  [
    "camping-safety-tips",
    "national-park-camping-permits",
    "camping-checklist-kenya",
    "beginners-guide-to-camping-in-kenya",
  ],
  [
    "family-camping-in-kenya",
    "camping-checklist-kenya",
    "camping-sites-with-tents-provided",
    "best-glamping-destinations-in-kenya",
  ],
  [
    "how-much-does-camping-cost-in-kenya",
    "affordable-camping-sites-near-nairobi",
    "beginners-guide-to-camping-in-kenya",
    "best-camping-sites-in-kenya",
  ],
];
const guides = () =>
  read(
    db
      .from("articles")
      .select("title,slug,excerpt,listing_filter")
      .eq("status", "published")
      .order("published_at", { ascending: false }),
  );
async function Home() {
  const [settings, data, articles, popular] = await Promise.all([
    read(db.from("site_settings").select("key,value")),
    search({}, 100),
    guides(),
    read(db.rpc("popular_places")),
  ]);
  const {
    home = {},
    features = {},
    contact = {},
  } = Object.fromEntries(settings.map((s) => [s.key, s.value]));
  const featured = [];
  for (const scene of [0, 1, 2, 3, 0, 1]) {
    const item =
      data.items.find((c) => !featured.includes(c) && artwork(c) === scene) ||
      data.items.find((c) => !featured.includes(c));
    if (item) featured.push(item);
  }
  return (
    <>
      <div className="discover-grid">
        <Menu home={home} />
        <main className="discover-feed">
          <section className="county-cover">
            <img
              src={
                /^https:\/\//.test(home.banner_url)
                  ? home.banner_url
                  : "/sunset.webp"
              }
              alt=""
              fetchPriority="high"
            />
            <div>
              <h1>
                {home.headline && home.headline !== "Find your wild in" ? (
                  <>
                    {home.headline} <em>{home.highlight}</em>
                  </>
                ) : (
                  <>
                    Good days
                    <br />
                    start <em>outside.</em>
                  </>
                )}
              </h1>
              <p>
                {home.subheading ||
                  "Find your next camping adventure in Kenya."}
              </p>
              <a href="/campsites">
                Explore campsites <ArrowRight size={16} />
              </a>
            </div>
          </section>
          <section
            className="home-trip-search"
            aria-label="Search by dates and guests"
          >
            <h2>Find a campsite</h2>
            <Finder p={{}} />
          </section>
          {home.show_categories !== false && (
            <section className="home-style-section">
              <h2>Explore by camping style</h2>
              <Chips />
            </section>
          )}
          <Stories />
          <div className="discover-title">
            <h2>Featured camps</h2>
            <a href="/campsites">View all {data.total} →</a>
          </div>
          <Cards items={featured} countyView />
          <p>
            {[contact.phone, contact.address, contact.whatsapp]
              .filter(Boolean)
              .join(" · ")}
          </p>
        </main>
        <aside className="discover-side">
          <div className="discover-map">
            <a href="/map">
              <MapPin size={18} />
              Explore Kenya on map
            </a>
          </div>
          <Groups />
          {[
            ["camps", "Popular camps", "campsites"],
            ["destinations", "Popular destinations", "destinations"],
          ].map(([key, title, path]) =>
            popular[key]?.length ? (
              <section className="panel" key={key}>
                <h3>{title}</h3>
                <small>By visitors over the past 30 days</small>
                {popular[key].map((x) => (
                  <a
                    key={x.slug}
                    className="guide"
                    href={"/" + path + "/" + x.slug}
                  >
                    {x.name} →
                  </a>
                ))}
              </section>
            ) : null,
          )}
          {home.show_guides !== false && (
            <section className="panel">
              <h3>Travel tips & guides</h3>
              {articles.slice(0, 3).map((x, i) => (
                <a className="guide" key={x.slug} href={"/guides/" + x.slug}>
                  <span className={"art pic" + (i + 1)} />
                  {x.title}
                  <ArrowRight size={16} />
                </a>
              ))}
            </section>
          )}
          <Popular />{" "}
          <section className="panel">
            <h3>Camps near you</h3>
            <p>Find stays within 100 km of your location.</p>
            <Nearby />
          </section>
        </aside>
      </div>
      <div className="discover-essentials">
        <Essentials />
      </div>
      {features.newsletter !== false && (
        <section className="home-newsletter" aria-labelledby="newsletter-title">
          <div className="newsletter-image">
            <img src="/kit-banner-0.webp" alt="" loading="lazy" />
          </div>
          <div className="newsletter-body">
            <div className="application-icon">
              <MailOpen size={24} aria-hidden="true" />
            </div>
            <h2 id="newsletter-title">The Camp Kenya newsletter</h2>
            <p>
              Get new campsite finds, practical packing tips and ideas for your
              next weekend away.
            </p>
            <Submit kind="newsletter" label="Sign me up" />
          </div>
        </section>
      )}
    </>
  );
}
async function Detail({ slug, p }) {
  const c = await read(
    db
      .from("campsite_cards")
      .select("*")
      .eq("slug", slug)
      .eq("status", "published")
      .maybeSingle(),
  );
  if (!c) notFound();
  const [benefits, videos, units, prices, photos, info, reviews] =
    await Promise.all([
      read(db.rpc("ck_benefits", { camp: c.id })),
      read(
        db
          .from("ck_videos")
          .select("video_id")
          .eq("campsite_id", c.id)
          .order("video_id"),
      ),
      read(
        db
          .from("accommodation_types")
          .select("*")
          .eq("campsite_id", c.id)
          .order("sort"),
      ),
      read(
        db
          .from("campsite_prices")
          .select("*")
          .eq("campsite_id", c.id)
          .order("sort"),
      ),
      read(
        db
          .from("campsite_images")
          .select("*")
          .eq("campsite_id", c.id)
          .order("sort"),
      ),
      read(
        db
          .from("campsites")
          .select(
            "description,address,phone,public_email,website,whatsapp,rules,directions,cancellation_policy",
          )
          .eq("id", c.id)
          .single(),
      ),
      read(
        db
          .from("reviews")
          .select("rating,body,review_responses(body),review_images(id,url)")
          .eq("campsite_id", c.id)
          .eq("status", "approved"),
      ),
    ]);
  const wa = whatsappNumber(info.whatsapp, info.phone);
  const isJangwani = slug === "jangwani-camp-sagana";
  const images = photos
    .filter((x) => x.url)
    .map((x) => ({
      url: x.url,
      alt: x.alt,
      credit: x.credit,
      area: x.is_area_photo,
    }));
  if (c.image?.url && images[0]?.url !== c.image.url) images.unshift(c.image);
  const gallery = images
    .filter((x, i) => images.findIndex((y) => x.url === y.url) === i)
    .slice(0, benefits?.photos || 3);
  const located = hasMapLocation(c);
  const highlights = [
    ...new Set([...c.categories, ...c.activities].map((x) => x.name)),
  ];
  const description = info.description || c.summary;
  const editorial =
    isJangwani &&
    !c.owner_id &&
    description?.includes(
      "This page was put together from public business information",
    );
  return (
    <main className="camp-page">
      <AvailabilityBar name={c.name} />
      <div className="camp-title">
        <div>
          <h1 data-campsite={c.id}>{c.name}</h1>
          <div className="camp-meta">
            {c.google_rating > 0 && (
              <span>
                <Star size={16} fill="#ffb339" color="#bb6507" />{" "}
                <b>{c.google_rating}</b> on Google
              </span>
            )}
            {c.county_slug && (
              <a href={"/counties/" + c.county_slug}>
                <MapPin size={17} />
                {c.county} County
              </a>
            )}
            {c.constituency_slug && (
              <a href={"/constituencies/" + c.constituency_slug}>
                {c.constituency}
              </a>
            )}
            {located && <a href="#location">Show map</a>}
            {c.verified && (
              <span className="verified">
                <BadgeCheck size={16} aria-hidden="true" /> Verified owner
              </span>
            )}
            {benefits?.slot && (
              <span className="verified">Founding member #{benefits.slot}</span>
            )}
          </div>
        </div>
        <div className="camp-tools">
          <ShareCamp />
          <Save id={c.id} />
        </div>
      </div>
      {gallery.length ? (
        <Gallery photos={gallery} name={c.name} />
      ) : (
        <figure
          className="camp-poster"
          data-landscape={isJangwani ? "sagana" : artwork(c)}
        >
          <img
            src={isJangwani ? "/sagana.webp" : "/camp-" + artwork(c) + ".webp"}
            fetchPriority="high"
            alt={
              isJangwani
                ? "Illustration of a tent and kayakers near waterfalls on the Sagana River"
                : "Camping illustration"
            }
          />
          <small>Artist’s illustration</small>
        </figure>
      )}
      <div className="camp-mobile">
        <a className="btn" href="#dates">
          Check availability
        </a>
        <a className="btn" href="#enquire">
          Contact camp
        </a>
      </div>
      <div className="camp-columns">
        <article className="camp-story">
          {highlights.length > 0 && (
            <ul className="camp-facts">
              {highlights.map((label) => {
                const Icon = /kayak|canoe/i.test(label)
                  ? Kayak
                  : /river|lake|beach/i.test(label)
                    ? Waves
                    : /water|swim/i.test(label)
                      ? WavesLadder
                      : /hike|mountain/i.test(label)
                        ? Mountain
                        : /forest/i.test(label)
                          ? Trees
                          : Tent;
                return (
                  <li key={label}>
                    <Icon size={23} />
                    {label}
                  </li>
                );
              })}
            </ul>
          )}
          <section>
            <h2>About this camp</h2>
            {editorial ? (
              <>
                <p>
                  Pitch your tent beside the Sagana River in Murang’a County.
                  Four waterfalls face the camp, and the river draws paddlers
                  for kayaking and white-water rafting.
                </p>
                <p>
                  For a quieter afternoon, ask the team about a nature walk or
                  archery. Check which activities are included in your stay and
                  whether you need to bring your own tent.
                </p>
                <small>
                  Based on the{" "}
                  <a href="https://jangwani.co.ke/web/service/camping/">
                    camp’s website
                  </a>
                  . The owner has yet to confirm this listing.
                </small>
              </>
            ) : (
              <p>{description}</p>
            )}
            {c.amenities.length > 0 && (
              <>
                <h3>Facilities</h3>
                <ul className="camp-facilities">
                  {c.amenities.map((x) => (
                    <li key={x.name}>
                      <Check size={18} />
                      {x.name}
                    </li>
                  ))}
                </ul>
              </>
            )}
            {videos.slice(0, benefits?.videos || 0).map((v) => (
              <iframe
                key={v.video_id}
                title={c.name + " video"}
                className="w-full aspect-video rounded-xl my-4"
                loading="lazy"
                allowFullScreen
                src={"https://www.youtube-nocookie.com/embed/" + v.video_id}
              />
            ))}
          </section>
          {(units.length > 0 || prices.length > 0) && (
            <section>
              <h2>Stay options & rates</h2>
              {units.map((u) => (
                <div key={u.id}>
                  <h3>{u.name}</h3>
                  <p>{u.description}</p>
                  {u.capacity && <p>Up to {u.capacity} guests per unit</p>}
                  {u.tent_provided && <p>Tent provided</p>}
                </div>
              ))}
              {prices.map((x) => (
                <p key={x.id}>
                  {units.find((u) => u.id === x.accommodation_type_id)?.name}{" "}
                  {x.label} ·{" "}
                  <b>
                    {x.currency} {x.amount}
                  </b>{" "}
                  per {x.unit} · {x.audience.replace("_", " ")} · {x.guest}{" "}
                  {x.notes}
                </p>
              ))}
            </section>
          )}
          {(info.rules || info.cancellation_policy) && (
            <section>
              <h2>Before you go</h2>
              <p>{info.rules}</p>
              <p>{info.cancellation_policy}</p>
            </section>
          )}
          {(located || info.address || info.directions) && (
            <section id="location">
              <h2>Getting there</h2>
              <p>{info.address}</p>
              <p>{info.directions}</p>
              {located && (
                <>
                  <div className="camp-map">
                    <MapView items={[c]} />
                  </div>
                  <a
                    className="camp-directions"
                    href={
                      "https://www.google.com/maps/dir/?api=1&destination=" +
                      c.lat +
                      "," +
                      c.lng
                    }
                  >
                    <Navigation size={17} /> Get directions
                  </a>
                </>
              )}
            </section>
          )}
          <section id="reviews">
            <h2>
              Camper reviews {reviews.length > 0 && "(" + reviews.length + ")"}
            </h2>
            {!reviews.length && <p>Stayed here? Share the first review.</p>}
            {reviews.map((r, i) => (
              <p key={i}>
                {r.rating}/5 · {r.body}
                {r.review_images?.map((x) =>
                  x.url.startsWith(
                    endpoint + "/storage/v1/object/public/photos/",
                  ) ? (
                    <img
                      key={x.id}
                      src={x.url}
                      width="200"
                      loading="lazy"
                      alt={"Camper photo at " + c.name}
                    />
                  ) : null,
                )}
                {r.review_responses?.body && (
                  <span className="block">
                    Host reply · {r.review_responses.body}
                  </span>
                )}
              </p>
            ))}
            <details>
              <summary>Write a review</summary>
              <Submit kind="review" id={c.id} label="Submit review" />
            </details>
          </section>
        </article>
        <aside id="enquire" className="camp-book">
          <h2>
            {c.price_from
              ? "From KSh " + Number(c.price_from).toLocaleString("en-KE")
              : "Plan your stay"}
          </h2>
          <p>
            {c.price_from
              ? c.price_unit && "Per " + c.price_unit
              : "Ask the camp for current rates."}
          </p>
          <a className="btn camp-choose" href="#dates">
            <CalendarDays size={19} />
            Check availability
            <ArrowRight size={18} />
          </a>
          <small>No payment now. The camp confirms your stay.</small>
          <div className="camp-contact">
            {wa && (
              <a
                data-event="whatsapp_click"
                href={"https://wa.me/" + wa}
                target="_blank"
                rel="noopener noreferrer"
              >
                <img src="/brands/whatsapp.svg" width="18" height="18" alt="" />
                WhatsApp
              </a>
            )}
            {info.phone && (
              <a
                data-event="phone_click"
                title={info.phone}
                href={"tel:" + info.phone}
              >
                <Phone size={17} />
                Call camp
              </a>
            )}
            {mailLink(info.public_email) && (
              <a data-event="email_click" href={mailLink(info.public_email)}>
                <Mail size={18} />
                Email
              </a>
            )}
            {/^https?:\/\//i.test(info.website) && (
              <a data-event="website_click" href={info.website}>
                <Globe size={17} />
                Website
              </a>
            )}
          </div>
          <details>
            <summary>Ask a question</summary>
            <Submit kind="inquiry" id={c.id} label="Send inquiry" />
          </details>
        </aside>
      </div>
      <StayCalendar
        camp={{ id: c.id, name: c.name, county: c.county, image: c.image }}
        units={units}
        prices={prices}
        p={p}
      />
      {!c.owner_id && (
        <div className="camp-claim">
          <b>Manage this campsite?</b>
          <Claim id={c.id} />
        </div>
      )}
      <CampLinks camp={c} />
    </main>
  );
}
async function Directory({
  page,
  p,
  title,
  intro,
  fixed,
  basePath = "/campsites",
}) {
  const map = page === "map";
  const base = map ? "/map" : basePath;
  const offset = pageOffset(p.offset);
  const f = filters(p);
  const facetTables = {
    county: "counties",
    constituency: "constituencies",
    type: "camping_categories",
    activity: "activities",
    amenity: "amenities",
  };
  const [data, ...facetRows] = await Promise.all([
    search(f, map ? 500 : PAGE_SIZE, map ? 0 : offset),
    ...Object.values(facetTables).map((table) =>
      read(db.from(table).select("name,slug").order("name")),
    ),
  ]);
  const options = Object.fromEntries(
    Object.keys(facetTables).map((key, index) => [key, facetRows[index]]),
  );
  function link(path, values, hash = "") {
    const query = new URLSearchParams(values);
    return path + (query.size ? "?" + query : "") + hash;
  }
  const chips = Object.keys(f)
    .filter((key) => key !== fixed && !["sort", "lng", "radius"].includes(key))
    .map((key) => {
      const value = f[key];
      const next = { ...f };
      delete next[key];
      if (key === "lat") {
        delete next.lng;
        delete next.radius;
        if (next.sort === "nearest") delete next.sort;
      }
      if (key === "checkin") delete next.checkout;
      const labels = {
        q: "Search · " + value,
        checkin: "From " + value,
        checkout: "To " + value,
        guests: value + " guests",
        max: "Up to KSh " + value,
        rating: value + "+ stars",
        family: "Family friendly",
        pets: "Pets allowed",
        accessible: "Accessible facilities",
        lat: "Near me",
      };
      return {
        key,
        label:
          labels[key] ||
          options[key]?.find((item) => item.slug === value)?.name ||
          value,
        href: link(base, next, "#stays"),
      };
    });
  const browse = link(map ? "/campsites" : "/map", f, "#stays");
  const cards = map ? data.items.slice(offset, offset + PAGE_SIZE) : data.items;
  const mapItems = map ? data.items.filter(hasMapLocation) : [];
  return (
    <main className={"county-page explore-page" + (map ? " explore-map" : "")}>
      <section className="county-cover explore-cover">
        <img
          src={map ? "/kenya-horizon.webp" : "/sunset.webp"}
          alt=""
          fetchPriority="high"
        />
        <div>
          <span>
            <Compass size={16} /> Explore Kenya
          </span>
          <h1>{title}</h1>
          {!fixed && (
            <p>
              {map
                ? "Find campsites by location, from the Rift Valley to the coast."
                : "Find a pitch, safari tent or glamping stay for your next trip."}
            </p>
          )}
        </div>
        <a href={browse}>
          {map ? <List size={18} /> : <MapIcon size={18} />}{" "}
          {map ? "List view" : "Map view"}
        </a>
      </section>
      {intro && <div className="explore-intro">{intro}</div>}
      <div className="county-catalog" id="stays">
        <CountyFilters
          options={options}
          params={f}
          base={base}
          count={chips.length}
          nationwide
          fixed={fixed}
        />
        <div className="county-total explore-count">
          <h2 data-results={data.total}>
            {data.total} {data.total === 1 ? "campsite" : "campsites"}
          </h2>
          {map && mapItems.length !== data.total && (
            <small>{mapItems.length} shown on the map</small>
          )}
        </div>
        <CountySort params={f} base={base} />
        <div className="county-matches">
          <div className="explore-tools">
            <Nearby base={base} params={f} />
            <a href={browse}>
              {map ? <List size={17} /> : <MapIcon size={17} />}
              {map ? "List view" : "Map view"}
            </a>
            <a href="/destinations">
              <MapPin size={17} /> Destinations
            </a>
          </div>
          {chips.length > 0 && (
            <div className="county-chips">
              {chips.map(({ key, label, href }) => (
                <a key={key} href={href} aria-label={"Remove " + label}>
                  {label}
                  <X size={14} />
                </a>
              ))}
              <a href={base + "#stays"}>Clear filters</a>
            </div>
          )}
          {f.checkin && (
            <p>
              Known blocked dates are excluded. Confirm availability with the
              host.
            </p>
          )}
          {map && <MapView items={mapItems} directory listHref={browse} />}
          {cards.length > 0 ? (
            <>
              {map && (
                <h2 className="explore-map-results" id="map-results">
                  Camps in these results
                </h2>
              )}
              <Cards items={cards} p={f} countyView />
              {map && data.total > 12 && (
                <a className="btn explore-more" href={browse}>
                  All {data.total} results <ArrowRight size={17} />
                </a>
              )}
            </>
          ) : (
            <div className="county-empty">
              <SearchX size={32} />
              <h2>
                {offset
                  ? "No more results on this page"
                  : "No camps match these filters"}
              </h2>
              <a href={offset ? link(base, f, "#stays") : base + "#stays"}>
                {offset ? "Back to first page" : "Clear filters"}
              </a>
            </div>
          )}
          {(cards.length > 0 || !offset) && (
            <Pagination
              path={base}
              offset={offset}
              total={map ? data.items.length : data.total}
              params={f}
              anchor={map ? "#map-results" : "#stays"}
            />
          )}
        </div>
      </div>
      {fixed && <AreaLinks path={basePath} />}
    </main>
  );
}
export default async function Page(props) {
  const [page, slug, extra] = (await props.params).route || [];
  if (extra || (page && !groups.slice(1).includes(page))) return Content(props);
  const [trail, content] = await Promise.all([
    Trail({ page, slug }),
    Content(props),
  ]);
  return (
    <>
      {trail}
      {content}
    </>
  );
}
async function Content({ params, searchParams }) {
  const [page, slug, extra] = (await params).route || [],
    p = await searchParams;
  if (!page) return <Home />;
  if (page === "track" && !slug) return <Tracking />;
  if (page === "trips" && !extra && /^[a-f0-9]{32}$/.test(slug || "")) {
    const t = await read(db.rpc("shared_trip", { t: slug }));
    if (!t) notFound();
    return (
      <main className="prose">
        <h1>{t.name}</h1>
        <p>
          Shared by {t.by} · {t.start_date || "Dates open"} {t.end_date}
        </p>
        <p>{t.notes}</p>
        {t.stops.map(({ camp, nights, note }, i) => (
          <article key={camp.id} className="panel">
            <h2>
              {i + 1}. <a href={"/campsites/" + camp.slug}>{camp.name}</a>
            </h2>
            <p>
              {camp.county} · {nights || 1} nights
            </p>
            <p>{note}</p>
          </article>
        ))}
        <p>This is a travel plan. Confirm availability with each host.</p>
      </main>
    );
  }
  if (page === "dashboard" || page === "admin") redirect("/account");
  if (page === "campsite" && slug) redirect("/campsites/" + slug);
  if (extra || !Object.hasOwn(labels, page)) notFound();
  if (page === "campsites" && slug) return <Detail slug={slug} p={p} />;
  if (page === "map" || page === "campsites")
    return <Directory page={page} title={labels[page]} p={p} />;
  if (Object.hasOwn(sections, page)) {
    const [table, key] = sections[page];
    const rows = await read(
      db
        .from(table)
        .select(
          key === "destination"
            ? "id,name,slug,intro,kind,image_url,is_popular,counties(name)"
            : key === "constituency"
              ? "name,slug,counties(name,slug)"
              : "id,name,slug,intro",
        )
        .order("name"),
    );
    if (slug) {
      const t = rows.find((x) => x.slug === slug);
      if (!t) notFound();
      const localGuides = (await guides()).filter((g) =>
        g.listing_filter?.[key]?.split?.(",").includes(slug),
      );
      const children =
        key === "county"
          ? await read(
              db
                .from("constituencies")
                .select("name,slug")
                .eq("county_id", t.id)
                .order("name"),
            )
          : [];
      if (key === "county")
        return (
          <County
            county={t}
            p={p}
            places={children}
            guides={localGuides}
            Cards={Cards}
          />
        );
      return (
        <Directory
          title={
            key === "constituency"
              ? "Camping in " + t.name + " Constituency"
              : key === "type"
                ? t.name
                : "Camping in " + t.name
          }
          intro={
            <>
              {" "}
              {key === "constituency" ? (
                <a href={"/counties/" + t.counties.slug}>
                  Browse all stays in {t.counties.name} County →
                </a>
              ) : (
                t.intro
              )}{" "}
              {localGuides.map((g) => (
                <a key={g.slug} className="guide" href={"/guides/" + g.slug}>
                  {g.title}
                </a>
              ))}
            </>
          }
          fixed={key}
          basePath={"/" + page + "/" + slug}
          p={{ ...p, [key]: slug }}
        />
      );
    }
    if (key === "county") return <Counties rows={rows} />;
    if (key === "destination") {
      const counts = await read(db.rpc("facet_counts"));
      return (
        <Destinations
          rows={rows}
          counts={counts.destinations || {}}
          params={p}
        />
      );
    }
    const offset = pageOffset(p.offset);
    return (
      <main>
        <h1 id="places">{labels[page]}</h1>
        <div className="cards">
          {rows.slice(offset, offset + PAGE_SIZE).map((t) => (
            <a className="panel" key={t.slug} href={"/" + page + "/" + t.slug}>
              {t.name}
            </a>
          ))}
        </div>
        <Pagination
          path={"/" + page}
          offset={offset}
          total={rows.length}
          anchor="#places"
        />
      </main>
    );
  }
  if (page === "guides") {
    if (slug) {
      const a = await read(
        db
          .from("articles")
          .select(
            "title,body,excerpt,author_name,updated_at,listing_filter,image_url,image_alt",
          )
          .eq("status", "published")
          .eq("slug", slug)
          .maybeSingle(),
      );
      if (!a) notFound();
      const related = (await guides())
        .filter(
          (g) =>
            g.slug !== slug &&
            topics.some(
              (group) => group.includes(slug) && group.includes(g.slug),
            ),
        )
        .slice(0, 3);
      const query = filters(a.listing_filter || {});
      if (query.sort === "recommended") delete query.sort;
      const dest =
        query.destination && Object.keys(query).length === 1
          ? await read(
              db
                .from("destinations")
                .select("name,slug")
                .eq("slug", query.destination)
                .maybeSingle(),
            )
          : null;
      const params = new URLSearchParams(query).toString();
      const label = dest
        ? "Campsites in " + dest.name
        : {
            "affordable-camping-sites-near-nairobi":
              "Campsites within 100 km of Nairobi",
            "family-camping-in-kenya": "Family camps, cabins and farm stays",
            "national-park-camping-permits":
              "National park and public campsites",
            "best-glamping-destinations-in-kenya":
              "Glamping and luxury camps in Kenya",
            "beginners-guide-to-camping-in-kenya": "Campsites with toilets",
            "how-much-does-camping-cost-in-kenya":
              "Compare campsite prices in Kenya",
            "camping-sites-with-tents-provided":
              "Explore tented camps in Kenya",
          }[slug] || "Browse campsites across Kenya";
      return (
        <main className="prose">
          <h1>{a.title}</h1>
          {a.image_url && (
            <img
              loading="lazy"
              decoding="async"
              src={a.image_url}
              alt={a.image_alt || ""}
            />
          )}
          <p>{a.excerpt}</p>
          <small>
            {a.author_name} ·{" "}
            {Math.max(1, Math.ceil(a.body.split(/\s+/).length / 200))} min read
            · Updated{" "}
            {new Date(a.updated_at).toLocaleDateString("en-KE", {
              timeZone: "Africa/Nairobi",
            })}
          </small>
          <GuideText article={a} slug={slug} />
          <a
            className="btn"
            href={
              dest
                ? "/destinations/" + dest.slug
                : "/campsites" + (params ? "?" + params : "")
            }
          >
            {label} →
          </a>
          {related.length > 0 && <h2>Related camping guides</h2>}
          {related.map((g) => (
            <a className="guide" href={"/guides/" + g.slug} key={g.slug}>
              {g.title} →
            </a>
          ))}
        </main>
      );
    }
    const offset = pageOffset(p.offset);
    const q = typeof p.q === "string" ? p.q.trim().slice(0, 100) : "";
    const matches = (await guides()).filter((a) =>
      [a.title, a.excerpt].join(" ").toLowerCase().includes(q.toLowerCase()),
    );
    return (
      <main>
        <h1>Camping guides</h1>
        <form className="options" action="/guides">
          <input
            type="search"
            name="q"
            placeholder="Search camping tips"
            aria-label="Search camping tips"
            defaultValue={q}
          />
          <button>Search guides</button>
          <a href="/guides">Show all</a>
        </form>
        <div className="cards" id="guide-results">
          {!matches.length && (
            <p>
              No guides match this search. Try another destination or select
              Show all.
            </p>
          )}
          {matches.slice(offset, offset + PAGE_SIZE).map((a, i) => (
            <a className="card" key={a.slug} href={"/guides/" + a.slug}>
              <div className={"art pic" + (i % 4)} />
              <div className="copy">
                <h3>{a.title}</h3>
                <p>{a.excerpt}</p>
              </div>
            </a>
          ))}
        </div>
        <Pagination
          path="/guides"
          offset={offset}
          total={matches.length}
          params={q ? { q } : {}}
          anchor="#guide-results"
        />
      </main>
    );
  }
  if (slug) notFound();
  if (page === "host") return <HostLanding />;
  const accountMode = {
    login: "login",
    register: "register",
    "sign-out": "logout",
    "forgot-password": "recover",
    reset: "reset",
  }[page];
  if (accountMode)
    return (
      <main className="account-entry">
        <AccountScreen mode={accountMode} listing={p.listing === "1"} />
      </main>
    );
  return (
    <main className="prose">
      <h1>{labels[page]}</h1>
      <Dashboard
        page={page}
        tab={
          page === "account"
            ? ["notifications", "bookings", "listings"].find((tab) =>
                Object.hasOwn(p, tab),
              )
            : undefined
        }
      />
    </main>
  );
}
