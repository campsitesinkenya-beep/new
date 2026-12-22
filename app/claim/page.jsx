import { ArrowRight, BadgeCheck, CalendarDays, Images } from "lucide-react";
import Breadcrumbs from "../breadcrumbs";
import { ClaimForm, ClaimSearch } from "../lazy";
import { db, read } from "../../lib/data";
import { picture } from "../../lib/pictures";
import { origin } from "../../lib/seo";
import "../claim.css";

export async function generateMetadata({ searchParams }) {
  const { camp } = await searchParams;
  return {
    title: "Claim your campsite",
    description:
      "Is your camp already on Campsites in Kenya? Ask to manage its page for free. Change the details, photos, prices and free dates yourself.",
    ...(origin() && !camp
      ? { alternates: { canonical: origin() + "/claim" } }
      : { robots: { index: false } }),
  };
}
const steps = [
  [BadgeCheck, "Tell us who you are", "Send your name, phone and some proof."],
  [CalendarDays, "We check it", "Our team makes sure the camp is yours."],
  [Images, "The page is yours", "Change photos, prices and dates any time."],
];
export default async function ClaimPage({ searchParams }) {
  const { camp: slug } = await searchParams;
  const camp =
    typeof slug === "string" && slug
      ? await read(
          db
            .from("campsite_cards")
            .select("id,name,slug,town,county,image,owner_id")
            .eq("slug", slug)
            .eq("status", "published")
            .maybeSingle(),
        )
      : null;
  return (
    <main className="claim-page">
      <Breadcrumbs title="Claim your campsite" path="/claim" />
      <div className="claim-columns">
        <section className="claim-main">
          <h1>{camp ? "Claim " + camp.name : "Claim your campsite"}</h1>
          {camp ? (
            <>
              <p className="guide-lede">
                Ask to manage this page. It is free. Only the owner, or someone
                the owner trusts, can do this.
              </p>
              <ClaimForm
                camp={{ id: camp.id, name: camp.name, slug: camp.slug }}
                taken={Boolean(camp.owner_id)}
              />
              <p>
                <a href="/claim">This is not my camp</a>
              </p>
            </>
          ) : (
            <>
              <p className="guide-lede">
                {slug
                  ? "We could not find that camp. Search for it here."
                  : "Your camp may already be on our site. Find it, then ask to manage its page. It is free."}
              </p>
              <ClaimSearch />
              <p>
                Not on our site yet? <a href="/host">List your campsite</a>
              </p>
            </>
          )}
        </section>
        <aside className="claim-side">
          {camp && (
            <a className="claim-camp" href={"/campsites/" + camp.slug}>
              {camp.image?.url && (
                <img
                  {...picture(camp.image.url, "360px")}
                  alt=""
                  loading="lazy"
                />
              )}
              <span>
                <b>{camp.name}</b>
                <small>
                  {[camp.town, camp.county && camp.county + " County"]
                    .filter(Boolean)
                    .join(", ")}
                </small>
              </span>
              <ArrowRight size={18} aria-hidden="true" />
            </a>
          )}
          <h2>How it works</h2>
          <ol>
            {steps.map(([Icon, title, text]) => (
              <li key={title}>
                <Icon size={21} aria-hidden="true" />
                <div>
                  <b>{title}</b>
                  <p>{text}</p>
                </div>
              </li>
            ))}
          </ol>
        </aside>
      </div>
    </main>
  );
}
