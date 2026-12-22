import { picture } from "../lib/pictures";
import { ArrowRight, CalendarDays, MapPin, MessageCircle } from "lucide-react";
import Breadcrumbs from "./breadcrumbs";
import DraftLink from "./draft-link";
import { ListingWizard } from "./lazy";

const benefits = [
  [
    MapPin,
    "Help campers find you",
    "Your camp shows on your county’s page and on the map of Kenya.",
  ],
  [
    CalendarDays,
    "Keep your own calendar",
    "Show which dates are free and see every booking request.",
  ],
  [
    MessageCircle,
    "Talk to guests yourself",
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
          About five minutes, and free. Stop any time. We keep your answers.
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
          <p>Help campers find your site, see free dates and ask to book.</p>
          <div className="host-actions">
            <DraftLink />
            <a href="/account?listings">I already have a listing</a>
          </div>
        </div>
        <img
          {...picture("/county-view-0.webp", "(max-width: 760px) 92vw, 640px")}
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
            <li>A phone number or email for campers</li>
          </ul>
          <p>
            Send your details and we will check them. Is your campsite already
            here? <a href="/claim">Claim it for free</a>.
          </p>
          <a href="/pricing">
            See listing prices <ArrowRight size={16} />
          </a>
        </section>
      </div>
    </main>
  );
}
