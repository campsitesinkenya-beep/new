export function editorial(rows, now = Date.now()) {
  const normalized = (v) =>
    (v || "")
      .toLowerCase()
      .replace(/[^\p{L}\p{N}]+/gu, " ")
      .trim();
  const maps = [new Map(), new Map(), new Map()];
  const pages = rows.map((r) => {
    const title = r.seo_title || r.name || r.title;
    const flags = [];
    if (!r.seo_title?.trim()) flags.push("Default title");
    if (!r.seo_description?.trim()) flags.push("Default description");
    if (now - Date.parse(r.updated_at) > 180 * 86400000)
      flags.push("Review age");
    const page = { ...r, flags };
    [title, r.seo_description, r.body || r.description || r.intro].forEach(
      (v, i) => {
        const k = normalized(v);
        if (!k || (i === 2 && k.length < 60)) return;
        const group = maps[i].get(k) || [];
        group.push(page);
        maps[i].set(k, group);
      },
    );
    return page;
  });
  maps.forEach((map, i) => {
    for (const matches of map.values())
      if (matches.length > 1)
        for (const m of matches)
          m.flags.push(
            ["Duplicate title", "Duplicate description", "Duplicate copy"][i] +
              " · " +
              matches
                .filter((x) => x !== m)
                .map((x) => x.path)
                .join(", "),
          );
  });
  return pages;
}
export function overlap(rows) {
  const queries = new Map();
  for (const {
    keys: [query, page],
  } of rows) {
    const paths = queries.get(query) || new Set();
    paths.add(page);
    queries.set(query, paths);
  }
  return [...queries]
    .filter(([, p]) => p.size > 1)
    .map(([query, set]) => ({ query, pages: [...set] }));
}
export function validMove(from, to, existing, moves) {
  return (
    /^\/[a-z0-9_-]+(\/[a-z0-9_-]+)?$/.test(from) &&
    !existing.has(from) &&
    existing.has(to) &&
    !moves.some((m) => [from, to].includes(m.old_path) || m.new_path === from)
  );
}
