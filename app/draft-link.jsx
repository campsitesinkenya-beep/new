"use client";
import { useSyncExternalStore } from "react";
import { ArrowRight } from "lucide-react";
import { DRAFT_KEY, progress } from "../lib/listing-draft";

const never = () => () => {};
const snapshot = () => {
  try {
    return localStorage.getItem(DRAFT_KEY);
  } catch {
    return null;
  }
};
export default function DraftLink() {
  const raw = useSyncExternalStore(never, snapshot, () => null);
  let values;
  try {
    values = JSON.parse(raw)?.values;
  } catch {}
  const percent = values ? progress(values) : 0;
  return (
    <a className="btn orange" href="/host?apply=1">
      {percent > 0
        ? "Continue your listing · " + percent + "%"
        : "Start your free listing"}
      <ArrowRight size={18} aria-hidden="true" />
    </a>
  );
}
