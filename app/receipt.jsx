"use client";
import { useState } from "react";
import { receiptPath } from "../lib/stays";

export default function Receipt({ value }) {
  const [copied, set] = useState(false);
  const url = location.origin + receiptPath(value);
  return (
    <section className="panel stack receipt">
      <h3>We got your request</h3>
      <strong>{value.reference}</strong>
      <p>
        The camp still has to say yes. Keep this private link to see the answer.
        Anyone who has the link can see your stay and cancel it.
      </p>
      <a href={url}>Track request →</a>
      <button
        type="button"
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(url);
            set(true);
          } catch {
            prompt("Copy this private link", url);
          }
        }}
      >
        {copied ? "Link copied" : "Copy private link"}
      </button>
      <small>No payment was taken. No email will be sent.</small>
    </section>
  );
}
