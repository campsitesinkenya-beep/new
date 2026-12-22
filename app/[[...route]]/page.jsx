import { ICON_PNG, SHARE } from "../../lib/brand";
import Link from "next/link";
import Pagination from "../pagination";
import { pageOffset, PAGE_SIZE } from "../../lib/pagination";
import { CountyFilters, CountySort } from "../county-controls";
import QuickFilters from "../quick-filters";
import Destinations from "../destination-directory";
import { List, Map as MapIcon, SearchX, X } from "lucide-react";
import HostLanding from "../host-landing";
import HomePage from "../home";
import GuidePages, { GuideIndex } from "../guide-pages";
import { faq } from "../faq";
import { CampIcon } from "../icons";
import { guideArt } from "../../lib/art";
import { Counties, County } from "../counties";
import { MapView } from "../kenya-map";
import { hasMapLocation } from "../../lib/map-location";
import { claimPath } from "../../lib/claims";
import Breadcrumbs from "../breadcrumbs";
import { Gallery, ShareCamp, AvailabilityBar } from "../camp-media";
import {
  Navigation,
  CalendarDays,
  BadgeCheck,
  Phone,
  Mail,
  Globe,
} from "lucide-react";
import { endpoint } from "../../lib/public-config";
import { CampLinks, AreaLinks, GuideText } from "../linked";
import { cache } from "react";
import {
  groups,
  origin,
  available,
  canonicalPath,
  jsonLd,
} from "../../lib/seo";
import { mailLink } from "../../lib/directory";
import { whatsappNumber } from "../../lib/stays";
import { notFound, redirect } from "next/navigation";
import { db, read, search, artwork, filters } from "../../lib/data";
import { Nearby, Submit } from "../actions";
import { SaveCamp, RecordView, PickUp } from "../saved";
import { AccountEntry, Dashboard, StayCalendar, Tracking } from "../lazy";
import GooglePhotos from "../google-photos";
import { brief } from "../../lib/device";
import { placePhoto } from "../../lib/places";
import { CampBadges, CardBadges } from "../badge";
import { CARD, picture } from "../../lib/pictures";
import { badgesFor } from "../../lib/badges";
import { PlaceCredit } from "../place-credit";
import { MapPin, ArrowRight, Compass, Star } from "lucide-react";
export const dynamic = "force-dynamic";
const sections = {
  "camping-types": ["camping_categories", "type"],
  destinations: ["destinations", "destination"],
  counties: ["counties", "county"],
  constituencies: ["constituencies", "constituency"],
};
const labels = {
  campsites: "All campsites in Kenya",
  guides: "Camping guides",
  host: "List your campsite",
  map: "Campsite map",
  saved: "Saved campsites",
  account: "My account",
  reset: "Choose a password",
  login: "Sign in",
  register: "Create an account",
  "forgot-password": "Reset your password",
  "sign-out": "Sign out",

  "camping-types": "Camping types",
  destinations: "Destinations",
  counties: "Counties",
  constituencies: "Constituencies",
};
// Public pages outside the directory groups.
const open = {
  map: {
    title: "Campsite map of Kenya",
    description:
      "See campsites across Kenya on one map. Zoom in on a park, lake or county. Tap a pin to see a camp, or find places to stay near you.",
  },
  host: {
    title: "List your campsite in Kenya for free",
    description:
      "Add your campsite, safari camp or cabins to Campsites in Kenya. It is free, we take no share of your bookings, and campers contact you directly.",
  },
};
const facts = cache(async (page, slug) => {
  const path = page
    ? "/" + page + (slug ? "/" + encodeURIComponent(slug) : "")
    : "/";
  const basic = {
    path,
    name: labels[page] || "Campsites in Kenya",
    description: {
      campsites:
        "See every campsite we list in Kenya. Pick a county, a style of camping and your dates, then contact the camp yourself.",
      guides:
        "Plan a camping trip in Kenya. Our easy guides cover costs, packing, safety and where to go.",
      counties:
        "Choose a county in Kenya to see its campsites and the areas inside it.",
      constituencies:
        "Find your constituency in Kenya and see the campsites there, or look at the whole county.",
      destinations:
        "See the best places to camp in Kenya and the campsites near each one.",
      "camping-types":
        "See the ways you can camp in Kenya, from lakeside sites to safari tents and glamping.",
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
  const total = section
    ? counts[page === "camping-types" ? "categories" : page]?.[slug] || 0
    : 0;
  const area =
    name +
    (page === "constituencies"
      ? " Constituency"
      : page === "counties"
        ? " County"
        : "");
  const title =
    item.seo_title ||
    (section
      ? page === "camping-types"
        ? name + " in Kenya"
        : total > 1
          ? total + " campsites in " + area
          : "Camping in " + area
      : camp && item.counties
        ? name + ", " + item.counties.name + " campsite"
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
      (section
        ? "Compare " +
          (total > 1 ? total + " " : "") +
          (page === "camping-types"
            ? name.toLowerCase() + " stays across Kenya"
            : "campsites in " + area + ", Kenya") +
          ". See ratings, maps and what each camp has, then contact them yourself."
        : title +
          ". See what the camp has, where it is and how to contact it."),
  };
});
export async function generateMetadata({ params, searchParams }) {
  const [page, slug, extra] = (await params).route || [],
    p = await searchParams;
  if (!extra && !slug && open[page]) {
    const base = origin();
    const plain = !Object.keys(p).length;
    return {
      ...open[page],
      robots: { index: Boolean(base && plain), follow: true },
      ...(base
        ? {
            alternates: { canonical: base + "/" + page },
            openGraph: {
              ...open[page],
              url: base + "/" + page,
              siteName: "Campsites in Kenya",
              images: [SHARE],
            },
          }
        : {}),
    };
  }
  if (extra || (page && !groups.slice(1).includes(page)))
    return {
      title: labels[page] || "Campsites in Kenya",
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
    (hub && Boolean(p.q || p.kind || p.topic)) ||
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
    ...(page
      ? {
          // Long names drop the site name so Google can show them in full.
          title: title.length > 48 ? { absolute: title } : title,
          description: info.description,
        }
      : {
          title: {
            absolute: "Campsites in Kenya | Find Camping Sites Near You",
          },
          description:
            "Find campsites in Kenya by county and style. Look at lakeside, safari, beach and mountain camping sites, then contact the camp yourself.",
        }),
    ...(base && page
      ? {
          openGraph: {
            title,
            description: info.description,
            url: base + canonicalPath(info.path, offset),
            siteName: "Campsites in Kenya",
            type: page === "guides" && slug ? "article" : "website",
            images: [SHARE],
          },
          twitter: {
            card: "summary_large_image",
            title,
            description: info.description,
            images: [SHARE.url],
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
async function campground(slug, url, description, base) {
  const [c, info] = await Promise.all([
    campCard(slug),
    read(
      db
        .from("campsites")
        .select("phone,website,address")
        .eq("slug", slug)
        .eq("status", "published")
        .maybeSingle(),
    ),
  ]);
  const photo = c.image?.url || "/camp-" + artwork(c) + ".webp";
  const awards = (await badgesFor([c.id])).get(c.id) || [];
  return {
    "@type": "Campground",
    "@id": url + "#camp",
    name: c.name,
    url,
    description,
    image: photo.startsWith("/") ? base + photo : photo,
    mainEntityOfPage: url,
    ...(c.price_from ? { priceRange: "From KES " + c.price_from } : {}),
    ...(c.pets_allowed === null || c.pets_allowed === undefined
      ? {}
      : { petsAllowed: c.pets_allowed }),
    // Reviews written by campers on this site. Google’s own are left out.
    ...(c.rating_count > 0 && c.rating_avg > 0
      ? {
          aggregateRating: {
            "@type": "AggregateRating",
            ratingValue: c.rating_avg,
            reviewCount: c.rating_count,
            bestRating: 5,
            worstRating: 1,
          },
        }
      : {}),
    ...(awards.length ? { award: awards.map((b) => b.name) } : {}),
    ...(info?.phone ? { telephone: info.phone } : {}),
    ...(/^https?:/.test(info?.website || "") ? { sameAs: info.website } : {}),
    address: {
      "@type": "PostalAddress",
      ...(info?.address ? { streetAddress: info.address } : {}),
      ...(c.town ? { addressLocality: c.town } : {}),
      ...(c.county ? { addressRegion: c.county } : {}),
      addressCountry: "KE",
    },
    ...(hasMapLocation(c)
      ? {
          geo: {
            "@type": "GeoCoordinates",
            latitude: c.lat,
            longitude: c.lng,
          },
        }
      : {}),
    ...(c.amenities.length
      ? {
          amenityFeature: c.amenities.map((x) => ({
            "@type": "LocationFeatureSpecification",
            name: x.name,
            value: true,
          })),
        }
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
    const site = { "@id": base + "/#website" },
      team = { "@id": base + "/#organization" };
    graph.push(
      {
        ...site,
        "@type": "WebSite",
        url: base + "/",
        name: "Campsites in Kenya",
        alternateName: ["Campsites In Kenya", "campsitesinkenya.co.ke"],
        inLanguage: "en-KE",
        publisher: team,
      },
      {
        ...team,
        "@type": "Organization",
        name: "Campsites in Kenya",
        url: base + "/",
        email: "campsitesinkenya@gmail.com",
        areaServed: { "@type": "Country", name: "Kenya" },
        logo: {
          "@type": "ImageObject",
          url: base + ICON_PNG,
          width: 1024,
          height: 1024,
        },
        founder: {
          "@type": "Person",
          name: "Blaire Gedi",
          sameAs: "https://x.com/BlaireGedi",
        },
      },
    );
    if (!page)
      graph.push({
        "@type": "WebPage",
        "@id": url + "#page",
        url,
        name: "Campsites in Kenya",
        isPartOf: site,
        about: { "@type": "Country", name: "Kenya" },
      });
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
              "@type": /camp(sites in)? kenya/i.test(item.author_name)
                ? "Organization"
                : "Person",
              name: item.author_name,
            }
          : undefined,
        publisher: team,
        mainEntityOfPage: url,
        image: base + guideArt(slug),
        inLanguage: "en-KE",
        isPartOf: site,
      });
    else if (page === "campsites" && slug)
      graph.push(await campground(slug, url, description, base));
    else
      graph.push({
        "@type": "CollectionPage",
        "@id": url + "#page",
        name,
        url,
        description,
        isPartOf: site,
        ...(slug &&
        ["counties", "destinations", "constituencies"].includes(page)
          ? {
              about: {
                "@type":
                  page === "destinations" ? "Place" : "AdministrativeArea",
                name:
                  name +
                  (page === "counties"
                    ? " County"
                    : page === "constituencies"
                      ? " Constituency"
                      : ""),
                containedInPlace: { "@type": "Country", name: "Kenya" },
              },
            }
          : {}),
      });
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
        {...picture(c.image.url, CARD)}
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
    <div className="art">
      <img
        loading="lazy"
        decoding="async"
        className="absolute inset-0 w-full h-full object-cover"
        {...picture("/area-" + artwork(c) + ".webp", CARD)}
        alt=""
      />
      <small>Illustration</small>
    </div>
  );
}
async function Cards({ items, p = {}, countyView = false }) {
  const awards = await badgesFor(items.map((c) => c.id));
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
            <SaveCamp
              camp={brief(
                c,
                c.image?.url || "/county-view-" + artwork(c) + ".webp",
              )}
            />
            <Link
              prefetch={false}
              href={"/campsites/" + c.slug + (dates ? "?" + dates : "")}
            >
              <span className="card-photo">
                <Art c={display} />
                <CardBadges list={awards.get(c.id)} />
              </span>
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
      .select(
        "title,slug,excerpt,body,listing_filter,article_categories(name,slug)",
      )
      .eq("status", "published")
      .order("published_at", { ascending: false }),
  );
async function Home() {
  const [settings, data, articles, popular, counts, faqs, counties] =
    await Promise.all([
      read(db.from("site_settings").select("key,value")),
      search({}, 100),
      guides(),
      read(db.rpc("popular_places")),
      read(db.rpc("facet_counts")),
      faq("Campers"),
      read(db.from("counties").select("name,slug").order("name")),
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
    <HomePage
      {...{ home, features, contact, featured, articles, popular, counts }}
      faqs={faqs}
      counties={counties}
      total={data.total}
      Cards={Cards}
    />
  );
}
const campCard = cache(async (slug) => {
  const c = await read(
    db
      .from("campsite_cards")
      .select("*")
      .eq("slug", slug)
      .eq("status", "published")
      .maybeSingle(),
  );
  if (!c) notFound();
  return c;
});
// Imported camps used to end with a source notice that is no longer shown.
const campText = (text) =>
  (text || "")
    .split(/\n{2,}/)
    .filter((x) => x && !/^This page was put together from public/.test(x));
const plainDate = (d) =>
  typeof d === "string" &&
  /^\d{4}-\d\d-\d\d$/.test(d) &&
  Number.isFinite(Date.parse(d))
    ? new Date(d).toLocaleDateString("en-GB", {
        day: "numeric",
        month: "short",
        timeZone: "UTC",
      })
    : null;
// The same number the calendar further down starts with.
const guestCount = (n) => Math.max(1, Math.min(200, Number(n) || 2));
async function Detail({ slug, p }) {
  const c = await campCard(slug);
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
    ...new Map(
      [...c.categories, ...c.activities].map((x) => [x.name, x]),
    ).values(),
  ];
  const summary = brief(
    c,
    gallery[0]?.url || "/county-view-" + artwork(c) + ".webp",
  );
  const near = placePhoto(c.destination?.slug, 1280);
  const awards = await badgesFor([c.id]);
  return (
    <main className="camp-page">
      <RecordView camp={summary} />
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
          <SaveCamp camp={summary} />
        </div>
      </div>
      {gallery.length ? (
        <Gallery photos={gallery} name={c.name} />
      ) : (
        <GooglePhotos slug={slug} name={c.name}>
          <figure
            className="camp-poster"
            data-landscape={isJangwani ? "sagana" : artwork(c)}
          >
            <img
              {...picture(
                isJangwani ? "/sagana.webp" : "/camp-" + artwork(c) + ".webp",
              )}
              fetchPriority="high"
              alt={
                isJangwani
                  ? "Illustration of a tent and kayakers near waterfalls on the Sagana River"
                  : "Camping illustration"
              }
            />
            <small>Artist’s illustration</small>
          </figure>
        </GooglePhotos>
      )}
      <div className="camp-mobile">
        <a className="btn" href="#dates">
          See free dates
        </a>
        <a className="btn" href="#enquire">
          Contact camp
        </a>
      </div>
      <div className="camp-columns">
        <article className="camp-story">
          {highlights.length > 0 && (
            <ul className="camp-facts">
              {highlights.map(({ name, slug }) => (
                <li key={name}>
                  <CampIcon slug={slug} size={23} />
                  {name}
                </li>
              ))}
            </ul>
          )}
          <CampBadges list={awards.get(c.id)} />
          <section>
            <h2>About this camp</h2>
            {campText(info.description || c.summary).map((text) => (
              <p key={text}>{text}</p>
            ))}
            {c.amenities.length > 0 && (
              <>
                <h3>Facilities</h3>
                <ul className="camp-facilities">
                  {c.amenities.map((x) => (
                    <li key={x.name}>
                      <CampIcon slug={x.slug} size={20} />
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
              <h2>Places to sleep and prices</h2>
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
          {near && (
            <section>
              <h2>Around {c.destination.name}</h2>
              <figure className="place-photo">
                <img
                  {...picture(near.url, "(max-width: 900px) 92vw, 760px")}
                  alt={near.alt}
                  loading="lazy"
                  width="1280"
                  height="720"
                />
                <PlaceCredit photo={near} />
              </figure>
              <p>
                This is the wider area, not the campsite itself.{" "}
                <a href={"/destinations/" + c.destination.slug}>
                  More camping in {c.destination.name}
                </a>
              </p>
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
          <div className="camp-plan">
            <h2>
              {c.price_from
                ? "From KSh " + Number(c.price_from).toLocaleString("en-KE")
                : "Plan your stay"}
            </h2>
            <p>
              {c.price_from
                ? c.price_unit && "Per " + c.price_unit
                : "Ask the camp for today’s price."}
            </p>
            <svg viewBox="0 0 120 46" aria-hidden="true">
              <circle cx="78" cy="30" r="13" />
              <path d="M0 38 Q22 24 46 35 T92 32 T120 36 V46 H0Z" />
              <path d="M24 38 36 18 48 38Z M36 25 32 38H40Z" />
            </svg>
          </div>
          <div className="camp-when">
            {[
              ["Arrive", plainDate(p.checkin) || "Add date"],
              ["Leave", plainDate(p.checkout) || "Add date"],
              ["Guests", String(guestCount(p.guests))],
            ].map(([label, value]) => (
              <a key={label} href="#dates">
                <small>{label}</small>
                <b>{value}</b>
              </a>
            ))}
          </div>
          <a className="btn camp-choose" href="#dates">
            <CalendarDays size={19} />
            See free dates
            <ArrowRight size={18} />
          </a>
          <small>No payment now. The camp confirms your stay.</small>
          <h3>Talk to the camp</h3>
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
          {!c.owner_id && (
            <div className="camp-claim">
              <a
                className="btn is-quiet"
                data-event="claim_click"
                rel="nofollow"
                href={claimPath(slug)}
              >
                Claim this listing <ArrowRight size={18} />
              </a>
              <small>Is this your camp? It is free to claim.</small>
            </div>
          )}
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
      <CampLinks camp={c} />
      <PickUp without={c.id} />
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
  const [data, facets, priced, ...facetRows] = await Promise.all([
    search(f, map ? 500 : PAGE_SIZE, map ? 0 : offset),
    read(db.rpc("facet_counts")),
    read(
      db
        .from("campsites")
        .select("id")
        .eq("status", "published")
        .gt("price_from", 0)
        .limit(1),
    ),
    ...Object.values(facetTables).map((table) =>
      read(db.from(table).select("name,slug").order("name")),
    ),
  ]);
  const countKeys = {
    county: "counties",
    constituency: "constituencies",
    type: "categories",
    activity: "activities",
    amenity: "amenities",
  };
  // Hide choices that would lead to an empty page, unless already chosen.
  const options = Object.fromEntries(
    Object.keys(facetTables).map((key, index) => [
      key,
      facetRows[index]
        .map((x) => ({ ...x, count: facets[countKeys[key]]?.[x.slug] || 0 }))
        .filter((x) => x.count || f[key]?.split(",").includes(x.slug))
        .sort((a, b) =>
          key === "county" || key === "constituency"
            ? a.name.localeCompare(b.name)
            : b.count - a.count,
        ),
    ]),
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
        accessible: "Easy to get around",
        lat: "Near me",
      };
      return {
        key,
        label:
          labels[key] ||
          options[key]
            ?.filter((item) => value.split(",").includes(item.slug))
            .map((item) => item.name)
            .join(", ") ||
          value,
        href: link(base, next, "#stays"),
      };
    });
  const browse = link(map ? "/campsites" : "/map", f, "#stays");
  const cards = map ? data.items.slice(offset, offset + PAGE_SIZE) : data.items;
  const live = !map && origin();
  const mapItems = map ? data.items.filter(hasMapLocation) : [];
  const view = fixed === "destination" ? placePhoto(p.destination, 1280) : null;
  return (
    <main className={"county-page explore-page" + (map ? " explore-map" : "")}>
      {map && <Breadcrumbs title="Campsite map" path="/map" />}
      <section className="county-cover explore-cover">
        <img
          {...picture(
            view?.url || (map ? "/kenya-horizon.webp" : "/sunset.webp"),
          )}
          alt=""
          fetchPriority="high"
        />
        <div>
          <span>
            <Compass size={16} /> Find camps
          </span>
          <h1>{title}</h1>
          {!fixed && (
            <p>
              {map
                ? "Find campsites by location, from the Rift Valley to the coast."
                : "Find a tent site, safari tent or glamping stay for your next trip."}
            </p>
          )}
        </div>
        <a href={browse}>
          {map ? <List size={18} /> : <MapIcon size={18} />}{" "}
          {map ? "List view" : "Map view"}
        </a>
      </section>
      {view && <PlaceCredit photo={view} />}
      {intro && <div className="explore-intro">{intro}</div>}
      <div className="county-catalog" id="stays">
        <CountyFilters
          options={options}
          params={f}
          base={base}
          count={chips.length}
          total={data.total}
          priced={priced.length > 0}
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
        <CountySort params={f} base={base} priced={priced.length > 0} />
        <div className="county-matches">
          <QuickFilters
            params={f}
            base={base}
            fixed={fixed}
            options={options}
          />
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
              We hide camps that say they are full. Ask the host to be sure
              there is space.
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
              {live && (
                <script
                  type="application/ld+json"
                  dangerouslySetInnerHTML={{
                    __html: jsonLd({
                      "@context": "https://schema.org",
                      "@type": "ItemList",
                      numberOfItems: data.total,
                      itemListElement: cards.map((c, i) => ({
                        "@type": "ListItem",
                        position: offset + i + 1,
                        name: c.name,
                        url: live + "/campsites/" + c.slug,
                      })),
                    }),
                  }}
                />
              )}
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
                  : "No camps match your choices"}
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
        <p>This is only a plan. Ask each host if they have space.</p>
      </main>
    );
  }
  // Older messages link to these addresses.
  if (page === "admin")
    redirect("/account" + (slug === "claims" ? "?claims=1" : ""));
  if (page === "dashboard")
    redirect("/account" + (slug === "camp" ? "?listings=1" : ""));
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
                  See all camps in {t.counties.name} County →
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
    const types = key === "type";
    const counts = await read(db.rpc("facet_counts"));
    const totals = counts[types ? "categories" : page] || {};
    return (
      <main className="county-page explore-page">
        <section className="county-cover explore-cover">
          <img
            {...picture(types ? "/county-view-2.webp" : "/county-view-0.webp")}
            alt=""
            fetchPriority="high"
          />
          <div>
            <h1 id="places">{types ? "Ways to camp" : labels[page]}</h1>
            <p>
              {types
                ? "From a two-person tent to a proper bed under canvas."
                : "Pick a constituency, or look at the whole county."}
            </p>
          </div>
        </section>
        <div className="tile-grid">
          {rows.slice(offset, offset + PAGE_SIZE).map((t) => (
            <a key={t.slug} href={"/" + page + "/" + t.slug}>
              {types ? (
                <CampIcon slug={t.slug} size={28} />
              ) : (
                <MapPin size={24} aria-hidden="true" />
              )}
              <b>{t.name}</b>
              <small>
                {totals[t.slug]
                  ? totals[t.slug] +
                    (totals[t.slug] === 1 ? " campsite" : " campsites")
                  : types
                    ? "No listings yet"
                    : t.counties?.name + " County"}
              </small>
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
            "title,body,excerpt,author_name,updated_at,listing_filter,image_url,image_alt,article_categories(name,slug)",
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
              "See campsite prices in Kenya",
            "camping-sites-with-tents-provided": "See tented camps in Kenya",
          }[slug] || "See campsites in Kenya";
      return (
        <GuidePages
          article={{ ...a, slug }}
          related={related}
          cta={{
            label,
            href: dest
              ? "/destinations/" + dest.slug
              : "/campsites" + (params ? "?" + params : ""),
          }}
        />
      );
    }
    return <GuideIndex rows={await guides()} params={p} />;
  }
  if (slug) notFound();
  if (page === "host") return <HostLanding applying={p.apply === "1"} />;
  const entry = {
    login: "in",
    register: "up",
    "forgot-password": "reset",
    "sign-out": "out",
  }[page];
  if (entry)
    return (
      <main className="prose account-page">
        <h1>{labels[page]}</h1>
        <AccountEntry mode={entry} listing={p.listing === "1"} />
      </main>
    );
  return (
    <main className="prose account-page">
      <h1>{labels[page]}</h1>
      {page === "reset" ? (
        <Submit kind="reset" label="Save password" />
      ) : (
        <Dashboard
          page={page}
          tab={
            page === "account"
              ? [
                  "notifications",
                  "bookings",
                  "listings",
                  "claims",
                  "export",
                  "badges",
                  "shop",
                  "orders",
                ].find((tab) => Object.hasOwn(p, tab))
              : undefined
          }
        />
      )}
    </main>
  );
}
