"use client";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { ChevronDown, ChevronLeft, ChevronRight, X } from "lucide-react";
import { monthDates } from "../lib/calendar";
import { today } from "../lib/basics";
import {
  choose,
  column,
  nightsBetween,
  say,
  shift,
  shiftMonth,
} from "../lib/dates";

const week = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const steps = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 };

export function MonthNav({ month, move, first, last, label }) {
  return (
    <div className="cal-nav">
      <button
        type="button"
        aria-label="Previous month"
        disabled={Boolean(first) && month <= first}
        onClick={() => move(-1)}
      >
        <ChevronLeft size={20} aria-hidden="true" />
      </button>
      <b aria-live="polite">
        {label || say(month + "-01", { month: "long", year: "numeric" })}
      </b>
      <button
        type="button"
        aria-label="Next month"
        disabled={Boolean(last) && month >= last}
        onClick={() => move(1)}
      >
        <ChevronRight size={20} aria-hidden="true" />
      </button>
    </div>
  );
}
export function WeekHead() {
  return week.map((d) => (
    <small key={d} aria-hidden="true">
      {d}
    </small>
  ));
}

function Month({ month, title, start, end, min, pick }) {
  return (
    <div className="cal-month">
      {title && <b>{say(month + "-01", { month: "long", year: "numeric" })}</b>}
      <div className="cal-grid">
        <WeekHead />
        {monthDates(month).map((d, i) => (
          <button
            type="button"
            key={d}
            data-day={d}
            style={i ? undefined : { gridColumnStart: column(d) }}
            disabled={Boolean(min) && d < min}
            aria-label={say(d, {
              weekday: "long",
              day: "numeric",
              month: "long",
              year: "numeric",
            })}
            aria-pressed={d === start || d === end}
            data-edge={
              end && d === start
                ? "start"
                : end && d === end
                  ? "end"
                  : undefined
            }
            data-between={d > start && d < end ? "" : undefined}
            data-today={d === today() ? "" : undefined}
            onClick={() => pick(d)}
          >
            {Number(d.slice(-2))}
          </button>
        ))}
      </div>
    </div>
  );
}

function Sheet({ start, end, min, range, anchor, onChange, onClose }) {
  const dialog = useRef(null),
    wanted = useRef(null),
    [month, view] = useState((start || min || today()).slice(0, 7));
  useEffect(() => {
    const box = dialog.current;
    box.showModal();
    // Phones use the bottom sheet from the stylesheet.
    if (innerWidth > 760) {
      const r = anchor.getBoundingClientRect();
      const { width, height } = box.getBoundingClientRect();
      box.style.left =
        Math.max(12, Math.min(r.left, innerWidth - width - 12)) + "px";
      const below = r.bottom + 10;
      box.style.top =
        (below + height < innerHeight - 8
          ? below
          : Math.max(8, Math.min(r.top - height - 10, innerHeight - height))) +
        "px";
    }
    (
      box.querySelector('[aria-pressed="true"]') ||
      box.querySelector("[data-day]:enabled")
    )?.focus({ preventScroll: true });
  }, [anchor]);
  useEffect(() => {
    if (!wanted.current) return;
    dialog.current
      .querySelector('[data-day="' + wanted.current + '"]')
      ?.focus({ preventScroll: true });
    wanted.current = null;
  }, [month]);
  function keys(e) {
    const from = e.target.dataset?.day;
    if (!from || !(e.key in steps)) return;
    e.preventDefault();
    const to = shift(from, steps[e.key]);
    if (min && to < min) return;
    const box = [...dialog.current.querySelectorAll("[data-day]")].find(
      (x) => x.dataset.day === to && x.offsetParent,
    );
    if (box) return box.focus();
    wanted.current = to;
    view(to.slice(0, 7));
  }
  function pick(d) {
    if (!range) {
      onChange(d);
      return onClose();
    }
    const next = choose({ start, end }, d);
    onChange(next.start, next.end);
    // The finished range is passed on because this render still holds the old one.
    if (next.end) onClose(next);
  }
  const n = nightsBetween(start, end);
  // Outside the form, so its styles and handlers do not reach the calendar.
  return createPortal(
    <dialog
      ref={dialog}
      className={"cal-sheet" + (range ? " is-range" : "")}
      aria-label={range ? "Choose your dates" : "Choose a date"}
      onClose={(e) => {
        e.stopPropagation();
        onClose();
      }}
      onKeyDown={keys}
      onClick={(e) => {
        e.stopPropagation();
        if (e.target === dialog.current) dialog.current.close();
      }}
    >
      <div>
        {range && (
          <div className="cal-head">
            <strong>
              {!start
                ? "When do you arrive?"
                : !end
                  ? "When do you leave?"
                  : n + (n === 1 ? " night" : " nights")}
            </strong>
            <button
              type="button"
              aria-label="Close calendar"
              onClick={() => dialog.current.close()}
            >
              <X size={19} aria-hidden="true" />
            </button>
          </div>
        )}
        <MonthNav
          month={month}
          move={(by) => view(shiftMonth(month, by))}
          first={min?.slice(0, 7)}
        />
        <div className="cal-months">
          <Month {...{ month, start, end, min, pick }} />
          {range && (
            <Month
              {...{ start, end, min, pick }}
              month={shiftMonth(month, 1)}
              title
            />
          )}
        </div>
        <div className="cal-foot">
          <button
            type="button"
            className="cal-clear"
            onClick={() => {
              if (range) onChange("", "");
              else onChange("");
            }}
          >
            Clear
          </button>
          <button
            type="button"
            className="btn"
            onClick={() => dialog.current.close()}
          >
            Done
          </button>
        </div>
      </div>
    </dialog>,
    document.body,
  );
}

function Trigger({ label, value, empty, open, disabled }) {
  return (
    <button
      type="button"
      className="date-trigger"
      aria-haspopup="dialog"
      data-empty={value ? undefined : ""}
      disabled={disabled}
      onClick={open}
    >
      <span className="date-label">{label}</span>
      <span className="date-value">
        {value
          ? say(value, { weekday: "short", day: "numeric", month: "short" })
          : empty}
        <ChevronDown size={17} aria-hidden="true" />
      </span>
    </button>
  );
}

// Two boxes that share one calendar.
export function DateRange({ start, end, onChange, icon }) {
  const [anchor, open] = useState(null);
  const show = (e) => open(e.currentTarget);
  function close(picked) {
    open(null);
    if (picked) return;
    // An arrival on its own means one night.
    if (start && !end) onChange(start, shift(start, 1));
  }
  return (
    <>
      {[
        ["Check in", start, "checkin"],
        ["Check out", end, "checkout"],
      ].map(([label, value, name], i) => (
        <div className="date-field" key={name}>
          {i === 0 && icon}
          <Trigger label={label} value={value} empty="Add date" open={show} />
          {value && <input type="hidden" name={name} value={value} />}
        </div>
      ))}
      {anchor && (
        <Sheet
          {...{ start, end, anchor, onChange }}
          min={today()}
          range
          onClose={close}
        />
      )}
    </>
  );
}

// One date, for forms inside the account area.
export function DateField({
  name,
  label,
  value,
  defaultValue = "",
  min,
  onChange,
}) {
  const [own, set] = useState(defaultValue || ""),
    [anchor, open] = useState(null);
  const shown = value ?? own;
  return (
    <div className="date-field is-boxed">
      <Trigger
        label={label}
        value={shown}
        empty="Choose a date"
        open={(e) => open(e.currentTarget)}
      />
      {name && <input type="hidden" name={name} value={shown} />}
      {anchor && (
        <Sheet
          start={shown}
          end=""
          min={min}
          anchor={anchor}
          onChange={(d) => {
            set(d);
            onChange?.(d);
          }}
          onClose={() => open(null)}
        />
      )}
    </div>
  );
}
