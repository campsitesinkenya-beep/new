"use client";
import { useState } from "react";
import { Check, Copy } from "lucide-react";

export default function CopyColour({ name, hex }) {
  const [done, set] = useState(false);
  return (
    <button
      type="button"
      style={{ background: hex }}
      data-dark={["#173F28", "#186746"].includes(hex) || undefined}
      aria-label={"Copy " + name + " " + hex}
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(hex);
          set(true);
          setTimeout(() => set(false), 1800);
        } catch {
          window.prompt("Copy this colour", hex);
        }
      }}
    >
      <span aria-live="polite">{done ? "Copied" : hex}</span>
      {done ? (
        <Check size={16} aria-hidden="true" />
      ) : (
        <Copy size={16} aria-hidden="true" />
      )}
    </button>
  );
}
