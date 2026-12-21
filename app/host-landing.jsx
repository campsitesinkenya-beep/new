import { ArrowRight, CalendarDays, MapPin, MessageCircle } from "lucide-react";
import Breadcrumbs from "./breadcrumbs";
import DraftLink from "./draft-link";
import ListingWizard from "./listing-wizard";

const benefits = [
  [
    MapPin,
    "Help campers find you",
    "Appear in your county’s results and on the Kenya campsite map.",
  ],
  [
    CalendarDays,
    "Manage your own calendar",
    "Show availability and keep track of booking requests.",
  ],
  [
    MessageCircle,
    "Talk directly with guests",
    "Add your website, email and WhatsApp so campers can reach you.",
  ],
];

export default function HostLanding({ applying }) {
  if (applying)
    return (
      <main className="host-apply">
        <Breadcrumbs title="List your campsite" path="/host" />
        <h1>List your campsite</h1>
        <p className="guide-lede">
          About five minutes, and free. Stop any time, your answers are kept.
        </p>
        <ListingWizard />
      </main>
    );

  return (
    <main className="host-landing">
      <Breadcrumbs title="List your campsite" path="/host" />
      <section className="host-intro">
        <div>
          <h1>List your campsite in Kenya</h1>
          <p>
            Give campers a place to discover your site, check availability and
            send a booking request.
          </p>
          <div className="host-actions">
            <DraftLink />
            <a href="/account?listings">Manage an existing listing</a>
          </div>
        </div>
        <img
          src="/county-view-0.webp"
          alt=""
          fetchPriority="high"
          width="880"
          height="580"
        />
      </section>
      <div className="host-content">
        <section>
          <h2>What you get with a free listing</h2>
          <div className="host-benefits">
            {benefits.map(([Icon, title, copy]) => (
              <article key={title}>
                <Icon size={22} />
                <div>
                  <h3>{title}</h3>
                  <p>{copy}</p>
                </div>
              </article>
            ))}
          </div>
        </section>
        <section className="host-prep">
          <h2>Before you start</h2>
          <ul>
            <li>Your campsite name and location</li>
            <li>A short description and photos</li>
            <li>Contact details for camper enquiries</li>
          </ul>
          <p>
            Submit your details for review. You can claim an existing campsite
            from its listing page.
          </p>
          <a href="/pricing">
            Compare listing plans <ArrowRight size={16} />
          </a>
        </section>
      </div>
    </main>
  );
}
