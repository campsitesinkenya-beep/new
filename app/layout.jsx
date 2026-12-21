import { ICON, ICON_PNG, SHARE } from "../lib/brand";
import SiteFooter from "./site-footer";
export const dynamic = "force-dynamic";
import Visits from "./visits";
import localFont from "next/font/local";
import "./style.css";
import "./camp.css";
import "./footer.css";
import "./outdoors.css";
import "./counties.css";
import "./discovery-finish.css";
import "./explore.css";
import "./pagination.css";
import "./theme.css";
import "./listing.css";
import "./directory.css";
import "./controls.css";
import "./header.css";
import "./award.css";
import "./hero.css";
import SiteHeader from "./site-header";
import { tagManager, VERIFICATION } from "../lib/google";
import { origin } from "../lib/seo";
// Loaded early, with a matching fallback so text does not jump.
const display = localFont({
  src: "./fonts/bricolage-grotesque.woff2",
  weight: "200 800",
  variable: "--bricolage",
  display: "swap",
});
const base = process.env.SITE_URL || "https://www.campsitesinkenya.co.ke";
export const metadata = {
  metadataBase: new URL(base),
  verification: { google: VERIFICATION },
  icons: {
    icon: [
      { url: ICON, type: "image/svg+xml" },
      { url: ICON_PNG, type: "image/png", sizes: "1024x1024" },
    ],
    apple: ICON_PNG,
  },
  openGraph: {
    siteName: "Campsites in Kenya",
    type: "website",
    images: [SHARE],
  },
  twitter: { card: "summary_large_image", images: [SHARE.url] },
  title: {
    default: "Campsites in Kenya | Find your next place to camp",
    template: "%s | Campsites in Kenya",
  },
  description:
    "Find camping spots, safari tents and glamping stays in Kenya. Look by county, see what each camp has and contact it yourself.",
};
export default function Layout({ children }) {
  return (
    <html lang="en" className={display.variable}>
      <head>
        {/* Preview copies with SITE_INDEX=off stay out of the statistics. */}
        {origin() && (
          <script dangerouslySetInnerHTML={{ __html: tagManager }} />
        )}
      </head>
      <body id="page-top">
        <Visits />
        <SiteHeader />
        {children}
        <SiteFooter />
      </body>
    </html>
  );
}
