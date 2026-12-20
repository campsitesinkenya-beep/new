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
import SiteHeader from "./site-header";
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
        <SiteHeader />
        {children}
        <SiteFooter />
      </body>
    </html>
  );
}
