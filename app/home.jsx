import Link from "next/link";
import { ArrowRight, MapPin, Map as MapIcon } from "lucide-react";
import { Finder, Nearby } from "./actions";
import { CampIcon } from "./icons";
import Essentials from "./essentials";
import Groups from "./groups";
import Newsletter from "./newsletter";
import DraftLink from "./draft-link";
import Faq from "./faq";
import { PlaceCredit } from "./place-credit";
import { PickUp } from "./saved";
import { guideArt } from "../lib/art";
import { placePhoto } from "../lib/places";

const styles = [
  ["Glamping", "glamping"],
  ["Lakeside", "lakeside-camping"],
  ["Safari tents", "safari-tented-camps"],
  ["Family", "family-camping"],
  ["Mountain", "mountain-camping"],
  ["Beach", "beach-camping"],
  ["Overland", "overland-camping"],
  ["Budget", "budget-camping"],
];
const places = [
  ["Maasai Mara", "destinations", "maasai-mara", "county-view-0"],
  ["Naivasha", "destinations", "naivasha", "county-view-1"],
  ["Diani", "destinations", "diani", "county-view-3"],
  ["Nanyuki", "destinations", "nanyuki", "county-view-2"],
  ["Sagana", "destinations", "sagana", "sagana"],
];
const camps = (n) => n + (n === 1 ? " camp" : " camps");

function Heading({ title, note, href, link }) {
  return (
    <div className="home-heading">
      <div>
        <h2>{title}</h2>
        {note && <p>{note}</p>}
      </div>
      {href && (
        <Link prefetch={false} href={href}>
          {link} <ArrowRight size={17} aria-hidden="true" />
        </Link>
      )}
    </div>
  );
}

export default function HomePage({
  home,
  features,
  contact,
  total,
  featured,
  articles,
  popular,
  counts,
  faqs,
  counties,
  Cards,
}) {
  const own = home.headline && home.headline !== "Find your wild in";
  const [lead, ...rest] = articles;
  const trending = [
    ...(popular.camps || []).map((x) => [x.name, "/campsites/" + x.slug]),
    ...(popular.destinations || []).map((x) => [
      x.name,
      "/destinations/" + x.slug,
    ]),
  ].slice(0, 6);
  return (
    <main className="home-page">
      <section className="home-hero">
        <img
          src={
            /^https:\/\//.test(home.banner_url)
              ? home.banner_url
              : "/sunset.webp"
          }
          alt=""
          fetchPriority="high"
        />
        <div className="home-hero-copy">
          <h1>
            {own ? (
              <>
                {home.headline} <em>{home.highlight}</em>
              </>
            ) : (
              <>
                Campsites in Kenya for days <em>outside.</em>
              </>
            )}
          </h1>
          <p>
            {home.subheading ||
              "Compare " +
                total +
                " camping sites by place, style and facilities, then contact them directly."}
          </p>
        </div>
        <Finder p={{}} quick />
      </section>

      {home.show_categories !== false && (
        <nav className="home-styles" aria-label="Camping styles">
          {styles.map(([label, slug]) => (
            <Link prefetch={false} href={"/camping-types/" + slug} key={slug}>
              <CampIcon slug={slug} size={26} />
              <b>{label}</b>
              {counts.categories?.[slug] > 0 && (
                <small>{camps(counts.categories[slug])}</small>
              )}
            </Link>
          ))}
        </nav>
      )}

      <PickUp />

      <section>
        <Heading
          title="Where the road leads"
          note="Savannah mornings, lake air or salt on your skin."
          href="/destinations"
          link="All destinations"
        />
        <div className="home-places">
          {places.map(([name, group, slug, image]) => {
            const photo = placePhoto(slug, 960);
            return (
              <article key={slug}>
                <Link prefetch={false} href={"/" + group + "/" + slug}>
                  <img
                    src={photo?.url || "/" + image + ".webp"}
                    alt={photo?.alt || ""}
                    width="640"
                    height="424"
                    loading="lazy"
                  />
                  <span>
                    <b>{name}</b>
                    {counts[group]?.[slug] > 0 && (
                      <small>{camps(counts[group][slug])}</small>
                    )}
                  </span>
                </Link>
                {photo && <PlaceCredit photo={photo} />}
              </article>
            );
          })}
        </div>
      </section>

      <section>
        <Heading
          title="Featured camps"
          note="A few good places to start."
          href="/campsites"
          link={"See all " + total}
        />
        <Cards items={featured} countyView />
      </section>

      <section className="home-map">
        <img src="/county-view-2.webp" alt="" loading="lazy" />
        <div>
          <h2>See what’s near you</h2>
          <p>
            Open the map to browse every camp by location, or find stays within
            100 km of where you are.
          </p>
          <div className="home-map-actions">
            <Link prefetch={false} href="/map">
              <MapIcon size={18} aria-hidden="true" /> Open the map
            </Link>
            <Nearby />
          </div>
          {trending.length > 0 && (
            <div className="home-trending">
              <small>Popular this month</small>
              {trending.map(([name, href]) => (
                <Link prefetch={false} href={href} key={href}>
                  <MapPin size={14} aria-hidden="true" /> {name}
                </Link>
              ))}
            </div>
          )}
        </div>
      </section>

      {home.show_guides !== false && lead && (
        <section>
          <Heading
            title="Read before you pack"
            note="Short, practical guides for camping in Kenya."
            href="/guides"
            link="All guides"
          />
          <div className="home-guides">
            <Link
              prefetch={false}
              className="home-guide-lead"
              href={"/guides/" + lead.slug}
            >
              <img src={guideArt(lead.slug)} alt="" loading="lazy" />
              <h3>{lead.title}</h3>
              <p>{lead.excerpt}</p>
            </Link>
            <div>
              {rest.slice(0, 4).map((x) => (
                <Link prefetch={false} href={"/guides/" + x.slug} key={x.slug}>
                  <img src={guideArt(x.slug)} alt="" loading="lazy" />
                  <span>
                    <h3>{x.title}</h3>
                    <p>{x.excerpt}</p>
                  </span>
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}

      {home.show_host !== false && (
        <section className="home-host">
          <div>
            <h2>{home.host_title || "Own a campsite?"}</h2>
            <p>
              {home.host_text ||
                "Share your outdoor space with campers across Kenya."}
            </p>
            <DraftLink />
          </div>
          <img src="/county-view-0.webp" alt="" loading="lazy" />
        </section>
      )}

      <section className="home-counties">
        <Heading
          title="Campsites by county"
          note="The counties with the most listed camps."
          href="/counties"
          link="All 47 counties"
        />
        <ul>
          {counties
            .map((c) => ({ ...c, n: counts.counties?.[c.slug] || 0 }))
            .filter((c) => c.n)
            .sort((a, b) => b.n - a.n)
            .slice(0, 16)
            .map((c) => (
              <li key={c.slug}>
                <Link prefetch={false} href={"/counties/" + c.slug}>
                  {c.name} <small>{c.n}</small>
                </Link>
              </li>
            ))}
        </ul>
      </section>
      <Faq title="Camping in Kenya, answered" rows={faqs} />
      <Essentials />
      <Groups />
      {features.newsletter !== false && <Newsletter />}
      {(contact.phone || contact.whatsapp) && (
        <p className="home-contact">
          {[contact.phone, contact.address, contact.whatsapp]
            .filter(Boolean)
            .join(" · ")}
        </p>
      )}
    </main>
  );
}
