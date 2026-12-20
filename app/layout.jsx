import Visits from "./visits";
import "@fontsource-variable/inter/index.css";
import "@fontsource-variable/plus-jakarta-sans/index.css";
import "leaflet/dist/leaflet.css";
import "./style.css";
import { Account } from "./actions";
import { Compass, Map, BookOpen, MapPin, House } from "lucide-react";
export const metadata = {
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
            Camp Kenya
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
          <a href="/host">Host a camp</a>
        </footer>
      </body>
    </html>
  );
}
