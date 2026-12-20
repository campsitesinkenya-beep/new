"use client";
import { useEffect, useState } from "react";
import { db, read } from "../lib/data";
import { editorial, validMove } from "../lib/editorial";
import { groups } from "../lib/seo";
const pages = [
  ["campsites", "campsites", "name,description"],
  ["articles", "guides", "title,body,listing_filter,image_url,image_alt"],
  ["counties", "counties", "name,intro"],
];
async function batch(table, fields) {
  const rows = [];
  for (let i = 0; ; i += 500) {
    let q = db
      .from(table)
      .select(fields)
      .order("id")
      .range(i, i + 499);
    if (["campsites", "articles"].includes(table))
      q = q.eq("status", "published");
    const b = await read(q);
    rows.push(...b);
    if (b.length < 500) return rows;
  }
}
async function load() {
  const [photos, moves, ...datasets] = await Promise.all([
    batch("campsite_images", "id,url,alt"),
    read(db.from("ck_redirects").select("*")),
    ...pages.map(([table, , fields]) =>
      batch(table, "id,slug,seo_title,seo_description,updated_at," + fields),
    ),
  ]);
  const rows = editorial(
    datasets.flatMap((data, i) =>
      data.map((r) => ({
        ...r,
        table: pages[i][0],
        path: "/" + pages[i][1] + "/" + r.slug,
      })),
    ),
  );
  const images = [
    ...photos.map((x) => ({ ...x, table: "campsite_images", field: "alt" })),
    ...rows
      .filter((r) => r.image_url)
      .map((r) => ({
        ...r,
        url: r.image_url,
        alt: r.image_alt,
        field: "image_alt",
      })),
  ];
  const topics = new Map();
  for (const r of rows.filter((x) => x.table === "articles")) {
    const tags = Object.entries(r.listing_filter || {})
      .filter(
        ([k, v]) =>
          ["county", "type", "destination", "constituency", "amenity"].includes(
            k,
          ) && v,
      )
      .flatMap(([k, v]) =>
        String(v)
          .split(",")
          .map((t) => k + " · " + t),
      );
    for (const tag of tags.length ? tags : ["General planning"]) {
      const list = topics.get(tag) || [];
      list.push(r);
      topics.set(tag, list);
    }
  }
  return { rows, images, moves, topics: [...topics] };
}
export default function Editorial() {
  const [data, set] = useState(null),
    [q, filter] = useState(""),
    [v, refresh] = useState(0),
    [msg, say] = useState(""),
    [issue, pick] = useState(""),
    [busy, wait] = useState(false);
  useEffect(() => {
    let active = true;
    load()
      .then((r) => {
        if (active) set(r);
      })
      .catch((e) => {
        if (active) say(e.message);
      });
    return () => {
      active = false;
    };
  }, [v]);
  async function save(job) {
    wait(true);
    say("");
    try {
      await job();
      say("Saved.");
      refresh((n) => n + 1);
    } catch (e) {
      say(e.message);
    } finally {
      wait(false);
    }
  }
  function update(e, r) {
    e.preventDefault();
    const values = Object.fromEntries(new FormData(e.currentTarget));
    save(() => {
      let req = db.from(r.table).update(values).eq("id", r.id);
      if (r.updated_at) req = req.eq("updated_at", r.updated_at);
      return read(req.select("id").single());
    });
  }
  if (!data) return <p>{msg || "Checking pages…"}</p>;
  const { rows, images, moves, topics } = data;
  const paths = new Set([
    ...groups.slice(1).map((g) => "/" + g),
    ...rows.map((r) => r.path),
  ]);
  const visible = rows.filter(
    (r) =>
      r.path.includes(q.toLowerCase()) &&
      (!issue || r.flags.some((f) => f.startsWith(issue))),
  );
  return (
    <fieldset className="panel" disabled={busy}>
      <h2>SEO & content</h2>
      <p role="status">{msg}</p>
      <div className="facts">
        {[
          ["Pages reviewed", rows.length],
          [
            "Duplicate flags",
            rows.filter((r) => r.flags.some((f) => f.startsWith("Duplicate")))
              .length,
          ],
          [
            "Over 180 days",
            rows.filter((r) => r.flags.includes("Review age")).length,
          ],
          ["Missing alt text", images.filter((r) => !r.alt?.trim()).length],
        ].map(([label, n]) => (
          <div key={label}>
            {label}
            <strong>{n}</strong>
          </div>
        ))}
      </div>
      <details>
        <summary>Topic map · {topics.length} groups</summary>
        <p>
          Guides grouped by assigned location, style and amenity. See Internal
          linking for uncovered topics.
        </p>
        {topics.map(([t, list]) => (
          <section key={t}>
            <h3>{t}</h3>
            {list.map((r) => (
              <a key={r.path} className="block underline" href={r.path}>
                {r.title}
              </a>
            ))}
          </section>
        ))}
      </details>
      <details>
        <summary>Permanent redirects · {moves.length}</summary>
        <p>
          Use a retired path and select its current replacement. Allow a minute
          for changes.
        </p>
        <form
          className="fields"
          onSubmit={(e) => {
            e.preventDefault();
            const form = e.currentTarget,
              m = Object.fromEntries(new FormData(form));
            save(async () => {
              if (!validMove(m.old_path, m.new_path, paths, moves))
                throw Error(
                  "Choose an unused old path and avoid redirect chains.",
                );
              const res = await fetch(m.old_path, {
                method: "HEAD",
                redirect: "manual",
              });
              if (res.status !== 404)
                throw Error("The old path must return 404.");
              await read(db.from("ck_redirects").insert(m));
              form.reset();
            });
          }}
        >
          <input
            name="old_path"
            aria-label="Old path"
            placeholder="/old-camp"
            required
          />
          <select name="new_path" aria-label="Destination">
            {[...paths].map((p) => (
              <option key={p}>{p}</option>
            ))}
          </select>
          <button className="btn">Add redirect</button>
        </form>
        {moves.map((m) => (
          <p key={m.old_path}>
            {m.old_path} → {m.new_path}{" "}
            <button
              onClick={() =>
                confirm("Remove this redirect?") &&
                save(() =>
                  read(
                    db.from("ck_redirects").delete().eq("old_path", m.old_path),
                  ),
                )
              }
            >
              Remove
            </button>
          </p>
        ))}
      </details>
      <details>
        <summary>Image descriptions · {images.length}</summary>
        {images
          .slice()
          .sort((a, b) => Number(!!a.alt) - Number(!!b.alt))
          .map((r) => (
            <form
              className="fields my-3"
              key={r.table + r.id}
              onSubmit={(e) => update(e, r)}
            >
              <img
                src={r.url}
                alt={r.alt || ""}
                loading="lazy"
                width="120"
                height="80"
              />
              <input
                name={r.field}
                aria-label="Alternative text"
                defaultValue={r.alt || ""}
              />
              <button>Save alt text</button>
            </form>
          ))}
      </details>
      <h3>Published camps, guides and counties</h3>
      <div className="fields">
        <input
          aria-label="Filter pages"
          placeholder="Search by path"
          value={q}
          onChange={(e) => filter(e.target.value)}
        />
        <select
          aria-label="Issue"
          value={issue}
          onChange={(e) => pick(e.target.value)}
        >
          <option value="">All pages</option>
          {[
            "Duplicate",
            "Review age",
            "Default title",
            "Default description",
          ].map((k) => (
            <option key={k}>{k}</option>
          ))}
        </select>
      </div>
      {visible.map((r) => (
        <details key={r.path}>
          <summary>
            {r.path} · {r.flags.length} flags
          </summary>
          <p>Updated {r.updated_at.slice(0, 10)}</p>
          {r.flags.map((f) => (
            <p key={f}>{f}</p>
          ))}
          <form onSubmit={(e) => update(e, r)}>
            <label>
              SEO title
              <input
                name="seo_title"
                defaultValue={r.seo_title || ""}
                placeholder={r.name || r.title}
              />
            </label>
            <label>
              Meta description
              <textarea
                name="seo_description"
                defaultValue={r.seo_description || ""}
              />
            </label>
            <button className="btn">Save metadata</button>
          </form>
        </details>
      ))}
    </fieldset>
  );
}
