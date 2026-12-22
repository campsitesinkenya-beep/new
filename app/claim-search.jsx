"use client";
import { useEffect, useState } from "react";
import { ArrowRight, Search } from "lucide-react";
import { call } from "../lib/session";
import { claimPath } from "../lib/claims";

export default function ClaimSearch() {
  const [q, type] = useState(""),
    [found, set] = useState(null),
    [msg, say] = useState("");
  const words = q.trim();
  useEffect(() => {
    if (words.length < 2) return;
    let live = true;
    const wait = setTimeout(
      () =>
        call("search_campsites", { p: { q: words }, lim: 8, off: 0 })
          .then((x) => {
            if (!live) return;
            set({ words, items: x.items || [] });
            say("");
          })
          .catch((e) => live && say(e.message)),
      250,
    );
    return () => {
      live = false;
      clearTimeout(wait);
    };
  }, [words]);
  const items = words.length > 1 && found ? found.items : [];
  return (
    <div className="claim-search">
      <label htmlFor="claim-q">Name of your camp</label>
      <div>
        <Search size={20} aria-hidden="true" />
        <input
          id="claim-q"
          type="search"
          autoComplete="off"
          placeholder="Type the camp’s name"
          value={q}
          onChange={(e) => type(e.target.value)}
        />
      </div>
      <p role="status">
        {msg ||
          (words.length > 1 && found?.words === words && !items.length
            ? "We found no camp with that name."
            : "")}
      </p>
      {items.length > 0 && (
        <ul>
          {items.map((c) => (
            <li key={c.slug}>
              <a href={claimPath(c.slug)}>
                <span>
                  <b>{c.name}</b>
                  <small>
                    {[c.town, c.county && c.county + " County"]
                      .filter(Boolean)
                      .join(", ")}
                  </small>
                </span>
                <span className="claim-go">
                  This is mine <ArrowRight size={17} aria-hidden="true" />
                </span>
              </a>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
