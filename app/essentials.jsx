"use client";
import { useEffect, useState, useRef } from "react";
import { ArrowRight, Check, MapPinned, X } from "lucide-react";
const gear = [
  [
    "Two-person tent",
    "Air out the tent and dry the flysheet before packing it away. Brush grit from the zips.",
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
    "Let the kettle cool, then wash and dry it. Leave the lid ajar during storage.",
  ],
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
export default function Essentials() {
  const [packed, setPacked] = useState([]),
    [view, setView] = useState("kit"),
    [canSave, save] = useState(true);
  const dialog = useRef(null);
  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(key) || "[]");
      if (Array.isArray(saved))
        setPacked(items.filter((x) => saved.includes(x)));
    } catch {
      save(false);
    }
  }, []);
  function toggle(item) {
    const next = packed.includes(item)
      ? packed.filter((x) => x !== item)
      : [...packed, item];
    setPacked(next);
    try {
      localStorage.setItem(key, JSON.stringify(next));
    } catch {
      save(false);
    }
  }
  function open(which) {
    setView(which);
    dialog.current.showModal();
  }
  return (
    <section className="essentials" aria-labelledby="kit-title">
      <div className="kit-heading">
        <h2 id="kit-title">Basecamp essentials</h2>
        <a href="/map">
          <MapPinned size={19} />
          Explore the map
        </a>
      </div>
      <div className="kit-cards">
        {gear.map(([item], i) => (
          <button
            key={item}
            aria-pressed={packed.includes(item)}
            onClick={() => toggle(item)}
            className="kit-item"
          >
            <img
              loading="lazy"
              decoding="async"
              src={"/kit-" + i + ".webp"}
              width="480"
              height="480"
              alt=""
            />
            <span>{item}</span>
            <i>{packed.includes(item) && <Check size={16} />}</i>
          </button>
        ))}
      </div>
      <div className="kit-banners">
        {["kit", "care"].map((which, i) => (
          <button
            key={which}
            onClick={() => open(which)}
            aria-haspopup="dialog"
          >
            <img loading="lazy" src={"/kit-banner-" + i + ".webp"} alt="" />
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
            <p>
              Check with your host about bedding, cooking facilities and what to
              bring.
            </p>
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
