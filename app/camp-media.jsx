"use client";
import { useState, useRef } from "react";
import { Share2, ChevronLeft, ChevronRight, X, Images } from "lucide-react";
export function ShareCamp() {
  const [message, set] = useState("");
  async function share() {
    const url = location.origin + location.pathname;
    try {
      if (navigator.share)
        return await navigator.share({ title: document.title, url });
      await navigator.clipboard.writeText(url);
      set("Link copied");
      setTimeout(() => set(""), 2500);
    } catch (error) {
      if (error.name !== "AbortError")
        window.prompt("Copy this camp link", url);
    }
  }
  return (
    <button type="button" onClick={share} aria-label="Share camp">
      <Share2 size={18} />
      <span aria-live="polite">{message || "Share"}</span>
    </button>
  );
}
export function Gallery({ photos, name }) {
  const [index, set] = useState(0),
    dialog = useRef(null);
  const active = photos[index];
  function step(d) {
    set((i) => (i + d + photos.length) % photos.length);
  }
  return (
    <>
      <div className="camp-images" data-count={Math.min(3, photos.length)}>
        {photos.slice(0, 3).map((x, i) => (
          <button
            type="button"
            aria-label={"Open photo " + (i + 1)}
            key={x.url}
            onClick={() => {
              set(i);
              dialog.current.showModal();
            }}
          >
            <img
              src={x.url}
              alt={x.alt || name}
              fetchPriority={i === 0 ? "high" : "auto"}
            />
            {x.area && <small>Area photo</small>}
            {i === Math.min(2, photos.length - 1) && (
              <strong>
                <Images size={17} /> {photos.length}{" "}
                {photos.length === 1 ? "photo" : "photos"}
              </strong>
            )}
          </button>
        ))}
      </div>
      <dialog
        ref={dialog}
        className="camp-lightbox"
        aria-label={name + " gallery"}
        onKeyDown={(e) => {
          if (e.key === "ArrowLeft") step(-1);
          if (e.key === "ArrowRight") step(1);
        }}
      >
        <button
          autoFocus
          aria-label="Close gallery"
          onClick={() => dialog.current.close()}
        >
          <X />
        </button>
        <img src={active.url} alt={active.alt || name} />
        <div>
          {photos.length > 1 && (
            <button aria-label="Previous photo" onClick={() => step(-1)}>
              <ChevronLeft />
            </button>
          )}
          <span aria-live="polite">
            {active.area ? "Area photo · " : ""}
            {index + 1} / {photos.length} {active.credit}
          </span>
          {photos.length > 1 && (
            <button aria-label="Next photo" onClick={() => step(1)}>
              <ChevronRight />
            </button>
          )}
        </div>
      </dialog>
    </>
  );
}
