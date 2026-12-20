"use client";
import { useState } from "react";
import { db } from "../lib/data";
export default function SearchConsole() {
  const [path, setPath] = useState("/"),
    [result, setResult] = useState(null),
    [busy, setBusy] = useState(false);
  async function run(action) {
    if (busy) return;
    setBusy(true);
    setResult(null);
    try {
      const {
        data: { session },
      } = await db.auth.getSession();
      if (!session) return setResult({ error: "Please sign in again." });
      const res = await fetch("/api/search-console", {
        method: "POST",
        headers: {
          Authorization: "Bearer " + session.access_token,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ action, path }),
      });
      setResult(await res.json());
    } catch {
      setResult({ error: "Could not reach the server." });
    } finally {
      setBusy(false);
    }
  }
  return (
    <fieldset className="panel" disabled={busy}>
      <h2>Google Search Console</h2>
      <p>
        Submit the{" "}
        <a className="underline" href="/sitemap.xml">
          grouped sitemap
        </a>{" "}
        after launch. Google decides when to crawl and index pages.
      </p>
      <div className="switches">
        <button onClick={() => run("submit")}>Submit sitemap</button>
        <button onClick={() => run("status")}>Check sitemap status</button>
      </div>
      <h3>Inspect a public URL</h3>
      <p>
        See Google’s last recorded status. This does not request a new crawl.
      </p>
      <form
        className="flex flex-wrap gap-2 my-3"
        onSubmit={(e) => {
          e.preventDefault();
          run("inspect");
        }}
      >
        <input
          className="min-w-0 flex-1"
          aria-label="Page URL or path"
          required
          value={path}
          onChange={(e) => setPath(e.target.value)}
        />
        <button className="btn">Inspect URL</button>
      </form>
      <div role="status">
        {busy
          ? "Checking…"
          : result &&
            Object.entries(result).map(([key, value]) => (
              <p className="break-all" key={key}>
                <strong>
                  {key === "error" ? "Setup or request error" : key}
                </strong>{" "}
                · {String(value)}
              </p>
            ))}
      </div>
    </fieldset>
  );
}
