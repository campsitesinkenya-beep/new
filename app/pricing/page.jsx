import Breadcrumbs from "../breadcrumbs";
import Faq, { faq } from "../faq";
import { db, read } from "../../lib/data";
import { origin } from "../../lib/seo";
import { ArrowRight, Check, Minus, Sunrise, TreePine } from "lucide-react";
export const dynamic = "force-dynamic";
export const metadata = {
  title: "Campsite listing prices in Kenya",
  description:
    "List your campsite for free or pay KSh 499 once for a permanent listing with a YouTube gallery. Keep direct bookings commission free.",
  ...(origin()
    ? { alternates: { canonical: origin() + "/pricing" } }
    : { robots: { index: false } }),
};
const rows = [
  ["Price", "KSh 0", "KSh 499, once"],
  ["Commission on direct bookings", "None", "None"],
  ["Website, WhatsApp, phone and email", true, true],
  ["Availability calendar", true, true],
  ["Direct booking requests", true, true],
  ["Photos", "3", "15"],
  ["YouTube videos on your page", false, "3"],
  ["Renewal", "None", "None"],
];
const how = [
  ["Fill in the form", "About five minutes. Your answers are saved as you go."],
  ["We review it", "We check the details before the listing goes live."],
  ["Campers contact you", "They call, message or send a booking request."],
];
const cell = (value) =>
  value === true ? (
    <Check size={19} role="img" aria-label="Included" />
  ) : value === false ? (
    <Minus size={19} role="img" aria-label="Not included" />
  ) : (
    value
  );
export default async function Pricing() {
  const [slots, faqs] = await Promise.all([
    read(db.rpc("ck_slots")),
    faq("Owners"),
  ]);
  const paidName = slots ? "Founding member" : "Lifetime";
  return (
    <main className="ck-pricing">
      <Breadcrumbs title="Listing plans" path="/pricing" />
      <h1>List free. Pay once if you want more.</h1>
      <p>
        One campsite per listing, and we take no commission on direct bookings.
      </p>
      <div className="ck-tiers">
        <section className="stay-box">
          <TreePine size={36} aria-hidden="true" />
          <h2>Free</h2>
          <h3>KSh 0</h3>
          <p>Everything campers need to find you and get in touch.</p>
          {[
            "Website, WhatsApp, phone and email",
            "Availability calendar",
            "Direct booking requests",
            "3 photos",
          ].map((x) => (
            <p key={x}>
              <Check size={17} aria-hidden="true" />
              {x}
            </p>
          ))}
          <a className="btn" href="/host?apply=1">
            Start your free listing <ArrowRight size={17} aria-hidden="true" />
          </a>
        </section>
        <section className="stay-box">
          <Sunrise size={36} aria-hidden="true" />
          <h2>{paidName}</h2>
          <h3>KSh 499 once</h3>
          <p>More room to show the place. No renewal or monthly charge.</p>
          {[
            "Everything in Free",
            "15 photos",
            "3 YouTube videos on your page",
            ...(slots ? ["Founding badge for the first 15 hosts"] : []),
          ].map((x) => (
            <p key={x}>
              <Check size={17} aria-hidden="true" />
              {x}
            </p>
          ))}
          {slots > 0 && <b>{slots} of 15 founding badges left</b>}
          <a className="btn" href="/account?listings=1">
            Upgrade a listing <ArrowRight size={17} aria-hidden="true" />
          </a>
        </section>
      </div>
      <p className="plan-note">
        New here? Submit your campsite first, then upgrade it from your account.
        {slots > 0 &&
          " Badges go to the first 15 distinct hosts with a verified payment. Starting checkout does not reserve one, and Lifetime stays KSh 499 afterwards."}
      </p>
      <section className="plan-table">
        <h2>Compare the plans</h2>
        <table>
          <thead>
            <tr>
              <td />
              <th scope="col">Free</th>
              <th scope="col">{paidName}</th>
            </tr>
          </thead>
          <tbody>
            {rows.map(([name, free, paid]) => (
              <tr key={name}>
                <th scope="row">{name}</th>
                <td>{cell(free)}</td>
                <td>{cell(paid)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
      <section className="plan-how">
        <h2>How listing works</h2>
        <ol>
          {how.map(([title, copy]) => (
            <li key={title}>
              <h3>{title}</h3>
              <p>{copy}</p>
            </li>
          ))}
        </ol>
      </section>
      <Faq title="Questions from hosts" rows={faqs} />
    </main>
  );
}
