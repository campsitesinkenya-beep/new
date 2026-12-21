import { LOGO_LIGHT } from "../lib/brand";
import { ArrowRight, ArrowUp, Map, Mail, TentTree } from "lucide-react";
import { db } from "../lib/data";
import { mailLink } from "../lib/directory";

const sections = [
  [
    "Explore Kenya",
    [
      ["All campsites", "/campsites"],
      ["Camping map", "/map"],
      ["Camping guides", "/guides"],
      ["Counties", "/counties"],
      ["Constituencies", "/constituencies"],
    ],
  ],
  [
    "Destinations",
    [
      ["Lake Naivasha", "/destinations/lake-naivasha"],
      ["Maasai Mara", "/destinations/maasai-mara"],
      ["Mount Kenya", "/destinations/mount-kenya"],
      ["Sagana", "/destinations/sagana"],
      ["All destinations", "/destinations"],
    ],
  ],
  [
    "Ways to camp",
    [
      ["Glamping", "/camping-types/glamping"],
      ["Beach camping", "/camping-types/beach-camping"],
      ["Lakeside camping", "/camping-types/lakeside-camping"],
      ["Safari tents", "/camping-types/safari-tented-camps"],
      ["All camping types", "/camping-types"],
    ],
  ],
  [
    "Campers & hosts",
    [
      ["My account", "/account"],
      ["Saved camps", "/saved"],
      ["List your campsite", "/host"],
      ["Listing prices", "/pricing"],
    ],
  ],
];
async function Contact() {
  const { data } = await db
    .from("site_settings")
    .select("value")
    .eq("key", "contact")
    .maybeSingle();
  const email = mailLink(data?.value?.email)
    ? data.value.email
    : "campsitesinkenya@gmail.com";
  return (
    <a className="ck-email" href={mailLink(email)}>
      <Mail size={16} />
      {email}
    </a>
  );
}
export default function SiteFooter() {
  return (
    <footer className="ck-footer">
      <div className="ck-horizon">
        <img
          alt=""
          loading="lazy"
          decoding="async"
          src="/kenya-horizon.webp"
          width="1600"
          height="533"
        />
        <div className="ck-frame">
          <h2>
            Where will you
            <br />
            camp <em>next?</em>
          </h2>
          <div className="ck-start">
            <a href="/campsites">
              Explore campsites <ArrowRight size={18} />
            </a>
            <a href="/map">
              <Map size={18} /> View map
            </a>
          </div>
        </div>
      </div>
      <div className="ck-frame">
        <div className="ck-columns">
          <div className="ck-intro">
            <a className="ck-wordmark" href="/">
              <img
                width="205"
                height="56"
                alt="Campsites in Kenya"
                src={LOGO_LIGHT}
              />
            </a>
            <p>
              Find a place to camp across Kenya and plan your stay directly with
              the people who host it.
            </p>
            <Contact />
          </div>
          {sections.map(([title, links]) => (
            <section key={title}>
              <h3>{title}</h3>
              <ul>
                {links.map(([label, url]) => (
                  <li key={url}>
                    <a href={url}>{label}</a>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
        <div className="ck-methods">
          <div>
            <TentTree size={23} />
            <span>
              <b>Listing payments via Paystack</b>
              <small>
                Payment options appear at checkout. Pay for stays directly with
                the camp.
              </small>
            </span>
          </div>
          <div
            className="ck-pay"
            role="img"
            aria-label="Visa, Mastercard, American Express and M-PESA"
          />
        </div>
        <div className="ck-credits">
          <span>© {new Date().getFullYear()} Campsites in Kenya</span>
          <span>
            Founded by{" "}
            <a href="https://x.com/BlaireGedi">
              <img src="/brands/x.svg" alt="" width="13" height="13" /> Blaire
              Gedi
            </a>
          </span>
          <a href="/brand">Brand</a>
          <a href="/privacy">Privacy policy</a>
          <a href="/terms">Terms of use</a>
          <a className="ck-up" href="#page-top">
            Back to top <ArrowUp size={16} />
          </a>
        </div>
      </div>
    </footer>
  );
}
