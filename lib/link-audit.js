import { groups } from "./seo.js";
export function publicPath(raw, base) {
  try {
    const u = new URL(raw, base);
    if (
      u.origin !== new URL(base).origin ||
      u.username ||
      u.password ||
      !/^\/(?:[a-z0-9_-]+(?:\/[a-z0-9_-]+)?)?$/i.test(u.pathname)
    )
      return null;
    if (
      u.pathname !== "/" &&
      !groups.slice(1).includes(u.pathname.split("/")[1])
    )
      return null;
    if (u.search && !/^\?offset=[1-9]\d{0,5}$/.test(u.search)) return null;
    return u.pathname + u.search;
  } catch {
    return null;
  }
}
export function analyse(pages, listed) {
  const nodes = new Map(
    pages.map((p) => [
      p.path,
      { ...p, incoming: new Set(), out: new Set(), guides: new Set() },
    ]),
  );
  const anchors = new Map();
  for (const n of nodes.values())
    for (const { to, label } of n.links) {
      if (to === n.path) continue;
      n.out.add(to);
      const t = nodes.get(to);
      if (t) {
        t.incoming.add(n.path);
        if (n.path.startsWith("/guides/")) t.guides.add(n.path);
        if (to.startsWith("/guides/")) n.guides.add(to);
      }
      anchors.set(label, (anchors.get(label) || 0) + 1);
    }
  const root = nodes.get("/"),
    q = [];
  if (root) {
    q.push(root);
    root.depth = 0;
  }
  for (const n of q)
    for (const path of n.out) {
      const t = nodes.get(path);
      if (t && t.depth === undefined) {
        t.depth = n.depth + 1;
        q.push(t);
      }
    }
  const all = [...nodes.values()],
    rows = all
      .filter((n) => listed.has(n.path) && n.ok && !n.noindex)
      .sort((a, b) => a.incoming.size - b.incoming.size);
  const gaps = rows.filter(
    (n) =>
      /^\/(counties|destinations|camping-types|constituencies)\//.test(
        n.path,
      ) && !n.guides.size,
  );
  return {
    rows,
    gaps,
    issues: all.filter((n) => !n.ok || (listed.has(n.path) && n.noindex)),
    orphans: rows.filter((n) => n.path !== "/" && !n.incoming.size),
    edges: all.reduce((sum, n) => sum + n.out.size, 0),
    anchors: [...anchors].sort((a, b) => b[1] - a[1]),
  };
}
export async function crawl(signal, progress) {
  const base = window.location.origin;
  async function sitemap(path) {
    const response = await fetch(path, { signal, credentials: "omit" });
    if (!response.ok)
      throw Error("Sitemap unavailable. Check SITE_URL and deployment.");
    const doc = new DOMParser().parseFromString(
      await response.text(),
      "application/xml",
    );
    if (doc.querySelector("parsererror")) throw Error("Invalid sitemap XML");
    return Array.from(
      doc.querySelectorAll("loc"),
      (el) => new URL(el.textContent).pathname,
    );
  }
  const listed = new Set();
  for (const file of await sitemap("/sitemap.xml")) {
    if (!/^\/sitemap-[a-z-]+\.xml$/.test(file))
      throw Error("Unexpected sitemap path");
    for (const path of await sitemap(file))
      if (publicPath(path, base)) listed.add(path);
  }
  if (!listed.has("/")) throw Error("Missing homepage in sitemap");
  const queue = [...listed],
    seen = new Set(queue),
    pages = [];
  async function visit(path) {
    try {
      const res = await fetch(path, {
        signal: AbortSignal.any([signal, AbortSignal.timeout(60000)]),
        credentials: "omit",
        redirect: "error",
      });
      if (!res.ok) throw Error(String(res.status));
      const template = document.createElement("template");
      template.innerHTML = await res.text();
      const doc = template.content,
        links = [];
      const noindex = doc.querySelector(
        'meta[name="robots"][content*="noindex"]',
      );
      for (const a of doc.querySelectorAll("a[href]")) {
        const to = publicPath(a.getAttribute("href"), base + path);
        if (!to || to === path) continue;
        const label = (
          a.querySelector("h2,h3,strong")?.textContent ||
          a.textContent ||
          a.getAttribute("aria-label") ||
          "Unlabelled"
        )
          .replace(/\s+/g, " ")
          .trim();
        links.push({ to, label });
        if (!seen.has(to)) {
          seen.add(to);
          queue.push(to);
        }
      }
      pages.push({
        path,
        links,
        ok: true,
        noindex: !!noindex,
        status: noindex ? "noindex" : "OK",
      });
    } catch (e) {
      if (signal.aborted) throw e;
      pages.push({
        path,
        links: [],
        ok: false,
        status: /^\d+$/.test(e.message) ? e.message : "Request failed",
      });
    }
    progress(pages.length, queue.length);
  }
  for (let i = 0; i < queue.length;) {
    const batch = queue.slice(i, i + 3);
    await Promise.all(batch.map(visit));
    i += batch.length;
  }
  return analyse(pages, listed);
}
