import SiteFooter from "./site-footer";
export const dynamic = "force-dynamic";
import Visits from "./visits";
import "@fontsource-variable/inter/index.css";
import "@fontsource-variable/bricolage-grotesque/index.css";
import "leaflet/dist/leaflet.css";
import "./style.css";
import "./camp.css";
import "./footer.css";
import "./outdoors.css";
import "@fontsource-variable/plus-jakarta-sans/index.css";
import "./counties.css";
import "./discovery-finish.css";
import HeaderAccount from "./header-account";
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
      <body id="page-top">
        <Visits />
        <header>
          <a href="/" className="brand">
            <img width="51" height="51" src="/SVG/camp-kenya.svg" alt="" />
            <span>
              Camp <strong style={{ color: "var(--orange)" }}>Kenya</strong>
            </span>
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
          <div className="header-actions">
            <HeaderAccount />
            <a className="btn orange" href="/host">
              + List your campsite
            </a>
          </div>
        </header>
        {children}
        <SiteFooter />
      </body>
    </html>
  );
}
