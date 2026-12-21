import Link from "next/link";
import { ArrowRight, Clock } from "lucide-react";
import { GuideText } from "./linked";
import { ShareCamp } from "./camp-media";
import ChipRow from "./chip-row";
import Campfire from "./campfire";
import { PlaceCredit } from "./place-credit";
import { headings, readMinutes } from "../lib/linking";
import { guideArt } from "../lib/art";
import { CARD, picture } from "../lib/pictures";
import { placePhoto } from "../lib/places";

const day = (value) =>
  new Date(value).toLocaleDateString("en-KE", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "Africa/Nairobi",
  });
const minutes = (body) => readMinutes(body) + " min read";
const cover = (a) => {
  const place = a.listing_filter?.destination;
  if (/^https:\/\//.test(a.image_url || ""))
    return { url: a.image_url, alt: a.image_alt || "" };
  return placePhoto(place, 1280) || { url: guideArt(a.slug), alt: "" };
};

function GuideCard({ guide, lead }) {
  const { url, alt } = cover(guide);
  return (
    <Link
      prefetch={false}
      className={"guide-card" + (lead ? " is-lead" : "")}
      href={"/guides/" + guide.slug}
    >
      <img
        {...picture(url, lead ? "(max-width: 900px) 92vw, 760px" : CARD)}
        alt={alt}
        width="640"
        height="424"
        loading={lead ? "eager" : "lazy"}
      />
      <span>
        <small>{guide.article_categories?.name}</small>
        <h2>{guide.title}</h2>
        <p>{guide.excerpt}</p>
        <small>{minutes(guide.body)}</small>
      </span>
    </Link>
  );
}

export function GuideIndex({ rows, params }) {
  const topics = [
    ...new Map(
      rows
        .filter((x) => x.article_categories)
        .map((x) => [x.article_categories.slug, x.article_categories.name]),
    ),
  ];
  const topic = topics.some(([slug]) => slug === params.topic)
    ? params.topic
    : "";
  const q = typeof params.q === "string" ? params.q.trim().slice(0, 80) : "";
  const shown = rows.filter(
    (x) =>
      (!topic || x.article_categories?.slug === topic) &&
      (x.title + " " + x.excerpt).toLowerCase().includes(q.toLowerCase()),
  );
  const [lead, ...rest] = shown;
  return (
    <main className="guide-index">
      <h1>Kenya camping guides</h1>
      <p className="guide-lede">
        Short, easy answers on where to camp, what it costs and what to pack.
      </p>
      <div className="guide-tools">
        <ChipRow className="guide-topics" label="Guide topics">
          <Link href="/guides" aria-current={topic ? undefined : "true"}>
            All guides
          </Link>
          {topics.map(([slug, name]) => (
            <Link
              key={slug}
              prefetch={false}
              href={"/guides?topic=" + slug}
              aria-current={topic === slug ? "true" : undefined}
            >
              {name}
            </Link>
          ))}
        </ChipRow>
        <form action="/guides">
          <input
            type="search"
            name="q"
            defaultValue={q}
            placeholder="Search guides"
            aria-label="Search guides"
          />
        </form>
      </div>
      {lead ? (
        <>
          <GuideCard guide={lead} lead />
          <div className="guide-grid">
            {rest.map((x) => (
              <GuideCard key={x.slug} guide={x} />
            ))}
          </div>
        </>
      ) : (
        <p className="guide-lede">
          No guide matches that yet. <Link href="/guides">See all guides</Link>
        </p>
      )}
    </main>
  );
}

export default function GuidePage({ article, related, cta }) {
  const { slug, title, body } = article;
  const parts = headings(body);
  const photo = cover(article);
  return (
    <main className="guide-article">
      <div className="guide-head">
        {article.article_categories && (
          <Link
            prefetch={false}
            href={"/guides?topic=" + article.article_categories.slug}
          >
            {article.article_categories.name}
          </Link>
        )}
        <h1>{title}</h1>
        <p className="guide-lede">{article.excerpt}</p>
        <p className="guide-meta">
          By{" "}
          {(article.author_name || "Campsites in Kenya").replace(
            "Campsites In Kenya",
            "Campsites in Kenya",
          )}
          <span>Updated {day(article.updated_at)}</span>
          <span>
            <Clock size={15} aria-hidden="true" /> {minutes(body)}
          </span>
        </p>
      </div>
      <figure>
        <img
          {...picture(photo.url, "(max-width: 1200px) 92vw, 1100px")}
          alt={photo.alt}
          width="1280"
          height="640"
          fetchPriority="high"
        />
        {photo.source && <PlaceCredit photo={photo} />}
      </figure>
      <div className="guide-columns">
        <article className="guide-body">
          <GuideText article={article} slug={slug} />
          <p className="guide-next">
            <Link prefetch={false} className="btn" href={cta.href}>
              {cta.label} <ArrowRight size={17} aria-hidden="true" />
            </Link>
          </p>
        </article>
        <aside>
          {parts.length > 1 && (
            <nav aria-label="In this guide">
              <h2>In this guide</h2>
              <ol>
                {parts.map((x) => (
                  <li key={x.id}>
                    <a href={"#" + x.id}>{x.name}</a>
                  </li>
                ))}
              </ol>
            </nav>
          )}
          <div className="guide-cta">
            <Campfire size={54} />
            <h2>Ready to pick a camp?</h2>
            <Link prefetch={false} className="btn orange" href={cta.href}>
              {cta.label}
            </Link>
          </div>
          <ShareCamp label="Share guide" />
        </aside>
      </div>
      {related.length > 0 && (
        <section>
          <h2>Read next</h2>
          <div className="guide-grid">
            {related.map((x) => (
              <GuideCard key={x.slug} guide={x} />
            ))}
          </div>
        </section>
      )}
    </main>
  );
}
