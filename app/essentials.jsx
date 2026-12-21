"use client";
import { picture, TILE } from "../lib/pictures";
import { useSyncExternalStore, useState, useRef } from "react";
import { ArrowRight, MapPinned, ShoppingBag, X } from "lucide-react";
const gear = [
  [
    "Two-person tent",
    "Air out the tent and dry the rain cover before you pack it away. Brush grit from the zips.",
  ],
  [
    "Hiking backpack",
    "Empty the pockets and loosen the straps. Wipe off mud with a damp cloth and air-dry in the shade.",
  ],
  [
    "Dry bag",
    "Rinse off sand and grit. Leave the bag open until the inside is dry.",
  ],
  [
    "Camp kettle",
    "Let the kettle cool, then wash and dry it. Leave the lid a little open when you store it.",
  ],
];
const productIds = [
  "two-person-tent",
  "hiking-backpack",
  "dry-bag",
  "camp-kettle",
];
const extras = [
  "Sleeping bag",
  "Sleeping mat",
  "Head torch",
  "Drinking water",
  "Food & snacks",
  "First-aid kit",
  "Rain jacket",
  "Rubbish bags",
];
const items = [...gear.map(([name]) => name), ...extras];
const key = "ck-weekend-kit-v1";
function subscribe(refresh) {
  window.addEventListener("storage", refresh);
  window.addEventListener("kit-updated", refresh);
  return () => {
    window.removeEventListener("storage", refresh);
    window.removeEventListener("kit-updated", refresh);
  };
}
function snapshot() {
  try {
    return localStorage.getItem(key) || "[]";
  } catch {
    return null;
  }
}
function readKit(raw) {
  try {
    const saved = JSON.parse(raw);
    return Array.isArray(saved) ? items.filter((x) => saved.includes(x)) : [];
  } catch {
    return [];
  }
}
export default function Essentials() {
  const raw = useSyncExternalStore(subscribe, snapshot, () => "[]");
  const [temporary, setTemporary] = useState(null);
  const packed = temporary ?? readKit(raw);
  const canSave = temporary === null && raw !== null;
  const [view, setView] = useState("kit");
  const dialog = useRef(null);
  function toggle(item) {
    const next = packed.includes(item)
      ? packed.filter((x) => x !== item)
      : [...packed, item];

    try {
      localStorage.setItem(key, JSON.stringify(next));
      setTemporary(null);
      window.dispatchEvent(new Event("kit-updated"));
    } catch {
      setTemporary(next);
    }
  }
  function open(which) {
    setView(which);
    dialog.current.showModal();
  }
  return (
    <section className="essentials" aria-labelledby="kit-title">
      <div className="kit-heading">
        <h2 id="kit-title">Things to pack</h2>
        <a href="/map">
          <MapPinned size={19} />
          Open the map
        </a>
      </div>
      <div className="kit-cards">
        {gear.map(([item], i) => (
          <a key={item} href={"/shop#" + productIds[i]} className="kit-item">
            <img
              loading="lazy"
              decoding="async"
              {...picture("/kit-" + i + ".webp", TILE)}
              width="480"
              height="480"
              alt=""
            />
            <span>{item}</span>
            <i>
              <ShoppingBag size={15} />
            </i>
          </a>
        ))}
      </div>
      <div className="kit-banners">
        {["kit", "care"].map((which, i) => (
          <button
            key={which}
            onClick={() => open(which)}
            aria-haspopup="dialog"
          >
            <img
              loading="lazy"
              {...picture(
                "/kit-banner-" + i + ".webp",
                "(max-width: 760px) 92vw, 620px",
              )}
              alt=""
            />
            <span>{i ? "Care for your gear" : "Build a weekend kit"}</span>
            <b>
              {i
                ? "Read the guide"
                : packed.length
                  ? packed.length + " of " + items.length + " packed"
                  : "Start planning"}
              <ArrowRight size={17} />
            </b>
          </button>
        ))}
      </div>
      <dialog
        ref={dialog}
        aria-labelledby="kit-modal-title"
        className="kit-modal"
      >
        <button
          className="kit-close"
          aria-label="Close"
          onClick={() => dialog.current.close()}
        >
          <X size={19} />
        </button>
        <h2 id="kit-modal-title">
          {view === "kit" ? "Your weekend kit" : "Care for your gear"}
        </h2>
        {view === "kit" ? (
          <>
            <p aria-live="polite">
              {packed.length} of {items.length} packed ·{" "}
              {canSave
                ? "Saved on this device"
                : "Changes last until you leave"}
            </p>
            <progress value={packed.length} max={items.length} />
            <div className="kit-list">
              {items.map((item) => (
                <label key={item}>
                  <input
                    type="checkbox"
                    checked={packed.includes(item)}
                    onChange={() => toggle(item)}
                  />
                  {item}
                </label>
              ))}
            </div>
            <p>Ask your host about bedding, cooking and what to bring.</p>
            <a className="btn" href="/map">
              Find a campsite <ArrowRight size={17} />
            </a>
          </>
        ) : (
          <>
            {gear.map(([name, care]) => (
              <section key={name}>
                <h3>{name}</h3>
                <p>{care}</p>
              </section>
            ))}
            <button onClick={() => setView("kit")}>
              Open packing list <ArrowRight size={17} />
            </button>
          </>
        )}
      </dialog>
    </section>
  );
}

const sampleProducts = [
  "A small tent for two people on a weekend trip.",
  "A hiking bag with room for water, warm clothes and a weekend kit.",
  "A bag that rolls shut and keeps your spare clothes dry.",
  "A kettle to boil water and make tea outdoors.",
];

export function GearShop() {
  return (
    <main className="gear-shop">
      <h1>Camping gear shop</h1>
      <p>
        Look at some gear for your next trip. Email us to ask about prices and
        what we have.
      </p>
      <div className="gear-shop-items">
        {gear.map(([name], i) => (
          <article key={name} id={productIds[i]}>
            <img
              {...picture("/kit-" + i + ".webp", "160px")}
              alt=""
              width="480"
              height="480"
              loading="lazy"
            />
            <h2>{name}</h2>
            <p>{sampleProducts[i]}</p>
            <a
              className="btn"
              href={
                "mailto:campsitesinkenya@gmail.com?subject=" +
                encodeURIComponent("Campsites in Kenya gear question: " + name)
              }
            >
              Ask about this item <ArrowRight size={16} />
            </a>
          </article>
        ))}
      </div>
    </main>
  );
}
