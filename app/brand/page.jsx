import { branded } from "../../lib/brand";
import { Download } from "lucide-react";
import Breadcrumbs from "../breadcrumbs";
import CopyColour from "../copy-colour";
import { origin } from "../../lib/seo";

export const metadata = {
  title: "Brand and logo downloads",
  description:
    "Download the Campsites in Kenya logo in SVG and PNG, with our colours, typeface and simple rules for using them.",
  ...(origin()
    ? { alternates: { canonical: origin() + "/brand" } }
    : { robots: { index: false } }),
};
const logos = [
  ["campsites-in-kenya", "Main logo", "For white and light backgrounds", ""],
  ["campsites-in-kenya-light", "Light logo", "For dark backgrounds", "dark"],
  ["campsites-in-kenya-mark", "Tent mark", "For small spaces", ""],
  ["campsites-in-kenya-icon", "App icon", "For profile pictures", "sand"],
  ["campsites-in-kenya-fire", "Campfire", "A supporting picture", ""],
];
const colours = [
  ["Forest", "#173F28", "Text and dark panels"],
  ["Leaf", "#186746", "Supporting buttons and links"],
  ["Ember", "#FF794D", "Main buttons"],
  ["Flame", "#F4622A", "The fire"],
  ["Sun", "#FFCA53", "Highlights"],
  ["Paper", "#FBF7EE", "Backgrounds"],
];
export default function Brand() {
  return (
    <main className="brand-page">
      <Breadcrumbs title="Brand" path="/brand" />
      <h1>Our logo and colours</h1>
      <p className="guide-lede">
        Writing about us, linking to us or listed with us? Take what you need.
      </p>
      <a
        className="btn orange"
        href={branded("/brand/campsites-in-kenya-logos.zip")}
        download
      >
        <Download size={18} aria-hidden="true" /> Download everything
      </a>
      <section className="brand-logos">
        {logos.map(([file, title, note, on]) => (
          <article key={file}>
            <div data-on={on || undefined}>
              <img src={branded("/brand/" + file + ".svg")} alt={title} />
            </div>
            <h2>{title}</h2>
            <p>{note}</p>
            <span>
              <a
                className="btn"
                href={branded("/brand/" + file + ".png")}
                download
              >
                <Download size={16} aria-hidden="true" /> PNG
              </a>
              <a
                className="btn is-quiet"
                href={branded("/brand/" + file + ".svg")}
                download
              >
                <Download size={16} aria-hidden="true" /> SVG
              </a>
            </span>
          </article>
        ))}
      </section>
      <p className="brand-hint">
        PNG works in documents, posts and messages. SVG stays sharp at any size,
        so use it for print and websites.
      </p>
      <section>
        <h2>Colours</h2>
        <ul className="brand-colours">
          {colours.map(([name, hex, use]) => (
            <li key={hex}>
              <CopyColour name={name} hex={hex} />
              <b>{name}</b>
              <small>{use}</small>
            </li>
          ))}
        </ul>
      </section>
      <section className="brand-rules">
        <div>
          <h2>Name and type</h2>
          <p>
            Write our name as <b>Campsites in Kenya</b>, with a small “in”. Our
            typeface is Bricolage Grotesque, free from Google Fonts.
          </p>
        </div>
        <div>
          <h2>Using the logo</h2>
          <ul>
            <li>Leave clear space around it, about the height of the fire.</li>
            <li>Keep the main logo at least 120 pixels or 30 mm wide.</li>
            <li>Don’t stretch, recolour or redraw it.</li>
            <li>
              Don’t use it as your own logo, or in a way that suggests we run or
              endorse your business.
            </li>
          </ul>
        </div>
      </section>
    </main>
  );
}
