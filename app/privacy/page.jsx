import Breadcrumbs from "../breadcrumbs";
import { origin } from "../../lib/seo";
export const metadata = {
  title: "Privacy policy",
  description:
    "How Campsites in Kenya handles profiles, booking enquiries, analytics, images and listing payments.",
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
        We use your account details to sign you in, manage listings and provide
        saved trips. Supabase provides authentication, storage and database
        services. HCode hosts the website.
      </p>
      <h2>Enquiries and public content</h2>
      <p>
        We share booking dates, guest counts, messages and contact details with
        the relevant campsite. Only share your private tracking link with people
        you trust. Published reviews, listings, public profiles and photos can
        be viewed or copied by others. Verification documents are private.
      </p>
      <h2>Payments and external services</h2>
      <p>
        Paystack receives a host’s email and payment details for listing
        checkout. We keep the payment reference, amount and status for
        accounting. Maps, embedded YouTube videos, WhatsApp and other external
        services may receive your IP address when used. Service providers may
        process information outside Kenya.
      </p>
      <h2>Analytics and retention</h2>
      <p>
        We measure views, searches, referrals, contact clicks and requests to
        improve listings. We also use Google Tag Manager, which loads Google
        measurement tools that may set cookies and receive your IP address. We
        use browser storage for login, preferences and session attribution.
        Camps you view or save while signed out, and unfinished listings, stay
        in your browser until you clear them or sign in. Some area photos load
        from Wikimedia Commons and Google. Disable optional tracking under
        Privacy &amp; account. We retain information while needed for the
        service, dispute handling and financial record keeping.
      </p>
      <h2>Your choices</h2>
      <p>
        Use Privacy &amp; account to export your data, update marketing
        preferences or delete your account. Some records may remain for
        accounting, disputes or shared listing management. For access,
        correction, deletion or objections, email{" "}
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
