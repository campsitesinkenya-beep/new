import { db } from "../lib/data";
import { mailLink } from "../lib/directory";
export const dynamic = "force-dynamic";
async function Contact() {
  const { data } = await db
    .from("site_settings")
    .select("value")
    .eq("key", "contact")
    .maybeSingle();
  const email = data?.value?.email;
  return (
    <div className="flex flex-wrap justify-between gap-3 w-full border-t border-green-900/20 py-3">
      <span>
        Founded by{" "}
        <a
          className="underline inline-flex items-center gap-1"
          href="https://x.com/BlaireGedi"
        >
          <img src="/brands/x.svg" alt="" width="15" height="15" />
          Blaire Gedi
        </a>
      </span>
      {mailLink(email) && (
        <a className="underline" href={mailLink(email)}>
          {email}
        </a>
      )}
    </div>
  );
}
import Visits from "./visits";
import "@fontsource-variable/inter/index.css";
import "@fontsource-variable/bricolage-grotesque/index.css";
import "leaflet/dist/leaflet.css";
import "./style.css";
import "./camp.css";
import { Account } from "./actions";
import { Compass, Map, BookOpen, MapPin, House } from "lucide-react";
const base = process.env.SITE_URL || "https://www.campsitesinkenya.co.ke";
export const metadata = {
  metadataBase: new URL(base),
  openGraph: {
    siteName: "Camp Kenya",
    type: "website",
    images: [{ url: "/sunset.webp", alt: "Camp Kenya outdoor escapes" }],
  },
  twitter: { card: "summary_large_image", images: ["/sunset.webp"] },
  title: {
    default: "Camp Kenya | Find your wild in Kenya",
    template: "%s | Camp Kenya",
  },
  description:
    "Discover camping spots, safari tents and glamping stays across Kenya. Explore by county, compare facilities and contact camps directly.",
};
export default function Layout({ children }) {
  return (
    <html lang="en">
      <body>
        <Visits />
        <header>
          <a href="/" className="brand">
            <img width="51" height="51" src="/SVG/camp-kenya.svg" alt="" />
            <span>Camp <strong style={{color:"var(--orange)"}}>Kenya</strong></span>
          </a>
          <nav>
            {[
              ["Home", "/", House],
              ["Explore", "/campsites", Compass],
              ["Map", "/map", Map],
              ["Guides", "/guides", BookOpen],
              ["Destinations", "/destinations", MapPin],
            ].map(([label, url, Icon]) => (
              <a key={url} href={url}>
                <Icon size={18} />
                {label}
              </a>
            ))}
          </nav>
          <Account />
          <a className="btn orange" href="/host">
            + List your campsite
          </a>
        </header>
        {children}
        <footer>
          <strong>Camp Kenya</strong>
          <a href="/counties">Counties</a>
          <a href="/constituencies">Constituencies</a>
          <a href="/destinations">Destinations</a>
          <a href="/camping-types">Camping types</a>
          <a href="/saved">Saved camps</a>
          <a href="/account">My account</a>
          <a href="/pricing">Listing prices</a>
          <a href="/host">Host a camp</a>
          <a href="/privacy">Privacy policy</a>
          <a href="/terms">Terms of use</a>
          <Contact />
          <div className="flex flex-wrap gap-3 items-center w-full justify-between py-2">
            <div>
              <strong>Listing payment options</strong>
              <small className="block">
                Available methods appear at Paystack checkout. Pay for stays
                directly with the camp.
              </small>
            </div>
            <div
              className="ck-pay"
              role="img"
              aria-label="Visa, Mastercard, American Express and M-PESA"
            ></div>
          </div>
        </footer>
      </body>
    </html>
  );
}
