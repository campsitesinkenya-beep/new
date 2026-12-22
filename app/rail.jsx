"use client";
import { useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

// A row of cards. All of them show when there is room. If not, people swipe
// or use the arrows.
export default function Rail({ title, intro, children }) {
  const track = useRef(null),
    [edge, set] = useState({ back: false, next: false });
  useEffect(() => {
    const row = track.current;
    const update = () =>
      set({
        back: row.scrollLeft > 4,
        next: row.scrollLeft + row.clientWidth < row.scrollWidth - 4,
      });
    update();
    const size = new ResizeObserver(update);
    size.observe(row);
    row.addEventListener("scroll", update, { passive: true });
    return () => {
      size.disconnect();
      row.removeEventListener("scroll", update);
    };
  }, []);
  const turn = (way) => {
    const row = track.current,
      step = row.children[1]
        ? row.children[1].offsetLeft - row.children[0].offsetLeft
        : row.clientWidth;
    row.scrollBy({
      left: way * Math.max(1, Math.floor(row.clientWidth / step)) * step,
    });
  };
  return (
    <section className="rail-row" data-links={title}>
      <div className="rail-head">
        <div>
          <h2>{title}</h2>
          {intro && <p>{intro}</p>}
        </div>
        {(edge.back || edge.next) && (
          <span>
            <button
              type="button"
              aria-label={"Earlier: " + title}
              disabled={!edge.back}
              onClick={() => turn(-1)}
            >
              <ChevronLeft size={20} aria-hidden="true" />
            </button>
            <button
              type="button"
              aria-label={"More: " + title}
              disabled={!edge.next}
              onClick={() => turn(1)}
            >
              <ChevronRight size={20} aria-hidden="true" />
            </button>
          </span>
        )}
      </div>
      <ul ref={track}>{children}</ul>
    </section>
  );
}
