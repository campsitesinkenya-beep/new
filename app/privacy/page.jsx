import Breadcrumbs from "../breadcrumbs";
import { origin } from "../../lib/seo";
export const metadata = {
  title: "Privacy policy",
  description:
    "What Campsites in Kenya does with your details, messages, photos and payments, in plain words.",
  ...(origin()
    ? { alternates: { canonical: origin() + "/privacy" } }
    : { robots: { index: false } }),
};
export default function Privacy() {
  return (
    <main className="prose">
      <Breadcrumbs title="Privacy policy" path="/privacy" />
      <h1>Privacy policy</h1>
      <p>Campsites in Kenya · 22 December 2026</p>
      <p>
        We use your account details to sign you in, look after your listings and
        keep your saved trips. A company called Supabase handles sign-in and
        stores our data. HCode hosts the website.
      </p>
      <h2>Messages and things others can see</h2>
      <p>
        When you ask to book, we send the camp your dates, how many people are
        coming, your message and your contact details. Only share your private
        booking link with people you trust. Anyone can see or copy reviews,
        listings, public profiles and photos. Papers you send us to prove who
        you are stay private.
      </p>
      <h2>Gear shop orders</h2>
      <p>
        When you buy from the shop, we keep your name, phone number, email,
        delivery address and what you bought. We use them to deliver your order
        and to help you after. The person who delivers it gets your name, phone
        number and address. We keep order records for our accounts. Your basket
        stays on your device until you order. Order emails are sent by a company
        called Resend.
      </p>
      <h2>Payments and other companies</h2>
      <p>
        When you pay online, Paystack gets your email and payment details. We
        keep the payment number, the amount and whether it went through, for our
        accounts. Maps, YouTube videos, WhatsApp and other outside services may
        get your IP address when you use them. Some of these companies may
        handle your data outside Kenya.
      </p>
      <h2>How we count visits and how long we keep data</h2>
      <p>
        We count page views, searches, booking requests, clicks on contact
        buttons and the site you came from. This helps us make the site better.
        We also use Google Tag Manager. It loads Google tools that may set
        cookies and get your IP address. Your browser remembers your sign-in,
        your choices and how you found us. Camps you look at or save without
        signing in, and listings you have not finished, stay in your browser
        until you clear them or sign in. Some area photos load from Wikimedia
        Commons and Google. You can turn off optional tracking under Privacy
        &amp; account. We keep data for as long as we need it to run the site,
        settle disputes and keep our money records.
      </p>
      <h2>Your choices</h2>
      <p>
        Use Privacy &amp; account to download your data, choose which emails you
        get or delete your account. We may keep some records for our accounts,
        for disputes or for a listing you share with others. To see, fix or
        delete your data, or to object to how we use it, email{" "}
        <a href="mailto:campsitesinkenya@gmail.com">
          campsitesinkenya@gmail.com
        </a>
        . You may also contact Kenya’s{" "}
        <a href="https://www.odpc.go.ke/">
          Office of the Data Protection Commissioner
        </a>
        .
      </p>
    </main>
  );
}
