"use client";
import { useState, useRef, useEffect } from "react";
import {
  CalendarDays,
  Share2,
  ChevronLeft,
  ChevronRight,
  X,
  Images,
} from "lucide-react";
export function ShareCamp({ label = "Share camp" }) {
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
      if (error.name !== "AbortError") window.prompt("Copy this link", url);
    }
  }
  return (
    <button type="button" onClick={share} aria-label={label}>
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

export function AvailabilityBar({ name }) {
  const [visible, show] = useState(false);
  useEffect(() => {
    const mobile = window.matchMedia("(max-width: 900px)");
    const desktopLink = document.querySelector(".camp-book .camp-choose");
    const mobileLink = document.querySelector(".camp-mobile a");
    if (!desktopLink || !mobileLink) return;
    function update() {
      const trigger = mobile.matches ? mobileLink : desktopLink;
      const rect = trigger.getBoundingClientRect();
      const other = desktopLink.getBoundingClientRect();
      show(
        rect.bottom <= 0 &&
          !(
            mobile.matches &&
            other.bottom > 0 &&
            other.top < window.innerHeight
          ),
      );
    }
    // Watch below the fold too, so jumping straight to the footer crosses a threshold.
    const passed = new IntersectionObserver(update, {
      rootMargin: "0px 0px 3000px 0px",
    });
    passed.observe(mobileLink);
    passed.observe(desktopLink);
    const observer = new IntersectionObserver(update, {
      threshold: [0, 0.01, 1],
    });
    observer.observe(mobileLink);
    observer.observe(desktopLink);
    window.addEventListener("resize", update);
    update();
    return () => {
      passed.disconnect();
      observer.disconnect();
      window.removeEventListener("resize", update);
    };
  }, [name]);
  if (!visible) return null;
  return (
    <div className="ck-availability">
      <div>
        <a className="ck-camp-name" href="#page-top">
          {name}
        </a>
        <a className="ck-jump" href="#reviews">
          Reviews
        </a>
        <a className="ck-jump" href="#enquire">
          Contact camp
        </a>
        <a href="#dates" className="btn">
          <CalendarDays size={18} />
          Check availability
        </a>
      </div>
    </div>
  );
}
