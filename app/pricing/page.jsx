import Breadcrumbs from "../breadcrumbs";
import { db, read } from "../../lib/data";
import { origin } from "../../lib/seo";
import { Check, TreePine, Sunrise } from "lucide-react";
export const dynamic = "force-dynamic";
export const metadata = {
  title: "Campsite listing prices in Kenya",
  description:
    "List your campsite for free or pay KSh 499 once for a permanent listing with a YouTube gallery. Keep direct bookings commission free.",
  ...(origin()
    ? { alternates: { canonical: origin() + "/pricing" } }
    : { robots: { index: false } }),
};
export default async function Pricing() {
  const slots = await read(db.rpc("ck_slots"));
  return (
    <main className="ck-pricing">
      <Breadcrumbs title="Listing plans" path="/pricing" />
      <h1>Welcome more campers</h1>
      <p>
        One campsite per listing. Keep your direct bookings commission free.
      </p>
      <div className="ck-tiers">
        {[false, true].map((paid) => (
          <section className="stay-box" key={String(paid)}>
            {paid ? <Sunrise size={36} /> : <TreePine size={36} />}
            <h2>{!paid ? "Free" : slots ? "Founding member" : "Lifetime"}</h2>
            <h3>{paid ? "KSh 499 once" : "KSh 0"}</h3>
            {paid && (
              <>
                <p>
                  Permanent Lifetime benefits for one campsite. No renewal or
                  monthly charge.
                </p>
                <b>
                  {slots
                    ? slots + " of 15 founding badges left"
                    : "All 15 founding badges claimed"}
                </b>
                <progress max="15" value={15 - slots} />
              </>
            )}
            {[
              "Website link, WhatsApp, phone and email",
              "Availability calendar",
              "Direct booking requests",
              paid ? "15 photos" : "3 photos",
              ...(paid ? ["3 embedded YouTube videos"] : []),
            ].map((x) => (
              <p key={x}>
                <Check size={17} />
                {x}
              </p>
            ))}
            <a className="btn" href={paid ? "/account?listings=1" : "/host"}>
              {paid ? "Manage my listings" : "List a campsite"}
            </a>
          </section>
        ))}
      </div>
      <p>
        The first 15 distinct hosts with a verified payment receive one founding
        badge each. Once they’re claimed, Lifetime stays KSh 499. Starting
        checkout does not reserve a badge.
      </p>
      <p>
        New here?{" "}
        <a className="underline" href="/host">
          Submit your first campsite
        </a>{" "}
        before upgrading. All listings remain subject to review.
      </p>
    </main>
  );
}
