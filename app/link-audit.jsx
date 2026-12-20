"use client";
import { useEffect, useRef, useState } from "react";
import { crawl } from "../lib/link-audit";
export default function LinkAudit() {
  const [report, setReport] = useState(null),
    [busy, wait] = useState(false),
    [msg, say] = useState(""),
    [filter, find] = useState("");
  const controller = useRef(null);
  useEffect(() => () => controller.current?.abort(), []);
  async function start() {
    const c = new AbortController();
    controller.current = c;
    wait(true);
    say("Reading sitemap groups…");
    setReport(null);
    try {
      const data = await crawl(c.signal, (n, total) =>
        say("Checked " + n + " of " + total + " discovered URLs"),
      );
      setReport(data);
      say(
        data.issues.length
          ? "Review failed checks before acting on gaps or orphan counts."
          : "Scan complete.",
      );
    } catch (e) {
      say(c.signal.aborted ? "Scan stopped." : e.message);
    } finally {
      wait(false);
    }
  }
  return (
    <section className="panel break-words">
      <h2>Internal linking</h2>
      <p>
        Scan public directory and guide links, starting with the sitemap.
        Includes pagination and excludes searches, private tools and external
        links. Keep this tab open. Results last until you leave this section.
      </p>
      <button
        className="btn my-3"
        onClick={() => (busy ? controller.current.abort() : start())}
      >
        {busy ? "Stop scan" : "Run link audit"}
      </button>
      <p role="status">{msg}</p>
      {report && (
        <>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 my-4">
            {[
              ["Indexable pages", report.rows.length],
              ["Page connections", report.edges],
              ["Possible orphans", report.orphans.length],
              ["Check issues", report.issues.length],
            ].map(([k, n]) => (
              <div className="panel" key={k}>
                {k}
                <h2>{n}</h2>
              </div>
            ))}
          </div>
          <details>
            <summary>
              Broken links and indexing issues ({report.issues.length})
            </summary>
            {report.issues.map((n) => (
              <p key={n.path}>
                {n.path} · {n.status} · Linked from{" "}
                {[...n.incoming].join(", ") || "sitemap only"}
              </p>
            ))}
          </details>
          <details>
            <summary>Guide coverage gaps ({report.gaps.length})</summary>
            <p>
              These locations or camping types have no direct connection to a
              guide. Check for a relevant article before writing a new one.
            </p>
            {report.gaps.map((n) => (
              <p key={n.path}>
                <a href={n.path}>{n.path}</a>
              </p>
            ))}
          </details>
          <details>
            <summary>Anchor text frequency</summary>
            {report.anchors.map(([label, n]) => (
              <p key={label}>
                {n} × {label}
                {/^(click here|read more|view|here|unlabelled)$/i.test(label)
                  ? " · Review wording"
                  : ""}
              </p>
            ))}
          </details>
          <h3>Page connections</h3>
          <p>
            Fewest referring pages first. Depth counts clicks from Home. Expand
            a row to review sources and destinations.
          </p>
          <input
            placeholder="Filter by page path"
            aria-label="Filter by page path"
            value={filter}
            onChange={(e) => find(e.target.value)}
          />
          {report.rows
            .filter((n) => n.path.includes(filter))
            .map((n) => (
              <details key={n.path}>
                <summary>
                  {n.path} · {n.incoming.size} in · {n.out.size} out · Depth{" "}
                  {n.depth ?? "unreachable"}
                </summary>
                {n.path !== "/" && n.incoming.size < 2 && (
                  <p>
                    Consider linking from a relevant guide or location page.
                  </p>
                )}
                <a
                  className="underline"
                  href={n.path}
                  target="_blank"
                  rel="noreferrer"
                >
                  View page
                </a>
                <p>Incoming · {[...n.incoming].join(", ") || "None"}</p>
                <p>Outgoing · {[...n.out].join(", ") || "None"}</p>
              </details>
            ))}
        </>
      )}
    </section>
  );
}
