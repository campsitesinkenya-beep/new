"use client";
import { useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

// One row of buttons, turned a page at a time. Only whole buttons are shown.
export default function ChipRow({ label, className = "", children }) {
  const track = useRef(null),
    pages = useRef([0]),
    [edge, set] = useState({ back: false, next: false });
  useEffect(() => {
    const row = track.current;
    const spacer = row.lastElementChild;
    const chips = [...row.children].slice(0, -1);
    const start = (el) => el.offsetLeft - chips[0].offsetLeft;
    const end = (el) => start(el) + el.offsetWidth;
    function update() {
      const from = row.scrollLeft,
        to = from + row.clientWidth;
      for (const el of chips)
        el.toggleAttribute(
          "data-out",
          start(el) < from - 3 || end(el) > to + 3,
        );
      set({ back: from > 3, next: end(chips.at(-1)) > to + 3 });
    }
    function measure() {
      // A page starts at each button that no longer fits on the one before.
      const starts = [0];
      for (const el of chips)
        if (end(el) - starts.at(-1) > row.clientWidth && start(el))
          starts.push(start(el));
      pages.current = starts;
      // Extra room lets the last page begin with a whole button.
      const spare = starts.at(-1) + row.clientWidth - end(chips.at(-1));
      spacer.style.width = (starts.length > 1 ? Math.max(0, spare) : 0) + "px";
      update();
    }
    measure();
    const picked = chips.find((el) => el.hasAttribute("aria-current"));
    if (picked)
      row.scrollTo({
        left: pages.current.findLast((x) => x <= start(picked)),
        behavior: "instant",
      });
    const size = new ResizeObserver(measure);
    size.observe(row);
    row.addEventListener("scroll", update, { passive: true });
    return () => {
      size.disconnect();
      row.removeEventListener("scroll", update);
    };
  }, [children]);
  function turn(way) {
    const row = track.current,
      from = row.scrollLeft;
    const target =
      way > 0
        ? pages.current.find((x) => x > from + 3)
        : pages.current.findLast((x) => x < from - 3);
    if (target !== undefined) row.scrollTo({ left: target });
  }
  return (
    <div className="chip-row" data-more={edge.back || edge.next || undefined}>
      <button
        type="button"
        aria-label="Show earlier options"
        disabled={!edge.back}
        onClick={() => turn(-1)}
      >
        <ChevronLeft size={20} aria-hidden="true" />
      </button>
      <nav className={className} aria-label={label} ref={track}>
        {children}
        <span aria-hidden="true" />
      </nav>
      <button
        type="button"
        aria-label="Show more options"
        disabled={!edge.next}
        onClick={() => turn(1)}
      >
        <ChevronRight size={20} aria-hidden="true" />
      </button>
    </div>
  );
}
