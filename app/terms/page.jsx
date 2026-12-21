import Breadcrumbs from "../breadcrumbs";
import { origin } from "../../lib/seo";
export const metadata = {
  title: "Terms of use",
  description:
    "Campsites in Kenya terms for campers and hosts, direct bookings, listing upgrades and refunds.",
  ...(origin()
    ? { alternates: { canonical: origin() + "/terms" } }
    : { robots: { index: false } }),
};
export default function Terms() {
  return (
    <main className="prose">
      <Breadcrumbs title="Terms of use" path="/terms" />
      <h1>Terms of use</h1>
      <p>Campsites in Kenya · 20 December 2026</p>
      <h2>Booking requests</h2>
      <p>
        Campsites in Kenya helps you contact hosts. A request is not a confirmed
        reservation. Confirm availability, prices, permits, cancellation terms
        and safety arrangements with the host before travelling. Pay the
        campsite directly for your stay.
      </p>
      <h2>Host responsibilities</h2>
      <p>
        Only list places you are authorised to represent. Keep details accurate
        and upload content you have permission to share. You allow us to display
        your submissions on Campsites in Kenya. We may remove misleading,
        unlawful or unsafe material.
      </p>
      <h2>Listing upgrades</h2>
      <p>
        Lifetime costs KSh 499 once for one campsite, without monthly renewal.
        It remains available while the listing and service operate, subject to
        moderation. Payment does not guarantee approval, ranking or bookings.
        The first 15 distinct hosts with verified payments receive a founding
        badge.
      </p>
      <p>
        Contact us about a duplicate charge or refund. A processed full or
        partial refund removes paid benefits and the badge. Your statutory
        rights remain unaffected.
      </p>
      <h2>Contact</h2>
      <p>
        <a href="mailto:campsitesinkenya@gmail.com">
          campsitesinkenya@gmail.com
        </a>{" "}
        · <a href="/privacy">Privacy policy</a>
      </p>
    </main>
  );
}
