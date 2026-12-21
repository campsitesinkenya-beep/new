import Breadcrumbs from "../breadcrumbs";
import { origin } from "../../lib/seo";
export const metadata = {
  title: "Terms of use",
  description:
    "The rules for campers and hosts on Campsites in Kenya: bookings, paid listings and refunds.",
  ...(origin()
    ? { alternates: { canonical: origin() + "/terms" } }
    : { robots: { index: false } }),
};
export default function Terms() {
  return (
    <main className="prose">
      <Breadcrumbs title="Terms of use" path="/terms" />
      <h1>Terms of use</h1>
      <p>Campsites in Kenya · 22 December 2026</p>
      <h2>Booking requests</h2>
      <p>
        Campsites in Kenya helps you contact hosts. A request is not a booking
        until the host says yes. Before you travel, ask the host about space,
        prices, permits, safety and what happens if you cancel. You pay the
        campsite directly for your stay.
      </p>
      <h2>What hosts must do</h2>
      <p>
        Only list a place if you own it or have the right to speak for it. Keep
        the details correct, and only add photos and words you are allowed to
        share. You allow us to show what you send on Campsites in Kenya. We may
        remove anything that is false, against the law or unsafe.
      </p>
      <h2>Paid listings</h2>
      <p>
        Lifetime costs KSh 499 for one campsite. You pay once, not every month.
        It lasts for as long as the listing and this website are running, and
        the listing must still follow our rules. Paying does not mean your
        listing will be approved, shown first or get bookings. The first 15
        different hosts whose payments go through get a founding badge.
      </p>
      <p>
        Contact us if you were charged twice or want a refund. If we refund all
        or part of a payment, the paid extras and the badge are removed. This
        does not take away any rights you have by law.
      </p>
      <h2>Gear shop</h2>
      <p>
        We sell the items in our gear shop ourselves. Prices are in Kenya
        shillings. Your order is agreed when you pay, or when we pack it if you
        pay on delivery. If an item runs out or a price is clearly wrong, we
        will tell you and return any money you paid. See{" "}
        <a href="/shop/delivery">delivery</a> and{" "}
        <a href="/shop/returns">returns and refunds</a>.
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
