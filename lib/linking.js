export function distance(a, b) {
  if (
    ![a.lat, a.lng, b.lat, b.lng].every(Number.isFinite) ||
    [a, b].some(
      (x) =>
        Math.abs(x.lat) > 90 || Math.abs(x.lng) > 180 || (!x.lat && !x.lng),
    )
  )
    return Infinity;
  const rad = Math.PI / 180;
  const h =
    Math.sin(((b.lat - a.lat) * rad) / 2) ** 2 +
    Math.cos(a.lat * rad) *
      Math.cos(b.lat * rad) *
      Math.sin(((b.lng - a.lng) * rad) / 2) ** 2;
  return 12742 * Math.asin(Math.min(1, Math.sqrt(h)));
}
export function recommendations(c, camps) {
  const tags = new Set(c.categories.map((t) => t.slug));
  const rows = camps
    .filter((x) => x.slug !== c.slug)
    .map((x) => ({
      ...x,
      km: distance(c, x),
      shared: x.categories.filter((t) => tags.has(t.slug)),
    }));
  const nearby = rows
    .filter((x) => x.km <= 50)
    .sort((a, b) => a.km - b.km)
    .slice(0, 4);
  const similar = rows
    .filter((x) => x.shared.length && !nearby.includes(x))
    .sort((a, b) => b.shared.length - a.shared.length || a.km - b.km)
    .slice(0, 4);
  return { nearby, similar };
}
export function places(c) {
  return [
    ["counties", c.county_slug, c.county],
    ["constituencies", c.constituency_slug, c.constituency],
    ["destinations", c.destination?.slug, c.destination?.name],
    ...(c.otherDestinations || []).map((d) => ["destinations", d.slug, d.name]),
    ...c.categories.map((t) => ["camping-types", t.slug, t.name]),
  ]
    .filter(([, slug, name]) => slug && name)
    .map(([group, slug, name]) => ({ href: "/" + group + "/" + slug, name }));
}
export function fits(c, f = {}) {
  const values = {
    destination: [
      c.destination?.slug,
      ...(c.otherDestinations || []).map((d) => d.slug),
    ],
    type: c.categories.map((t) => t.slug),
    county: [c.county_slug],
    constituency: [c.constituency_slug],
  };
  const keys = Object.keys(values).filter(
    (k) => typeof f?.[k] === "string" && f[k],
  );
  return (
    keys.length > 0 &&
    keys.every((k) => f[k].split(",").some((v) => values[k].includes(v)))
  );
}
export function paragraphs(body, options, self) {
  const targets = new Map(
    options.filter((x) => x.href !== self).map((x) => [x.href, x.name]),
  );
  const used = new Set();
  const explicit = /\[([^\]\n]+)\]\(([^)\n]+)\)/g;
  for (const [, , href] of body.matchAll(explicit))
    if (targets.has(href)) used.add(href);
  const choices = [...targets]
    .filter(([, n]) => n.length >= 5)
    .sort((a, b) => b[1].length - a[1].length);
  let added = 0;
  return body.split("\n").map((line) => {
    if (line.startsWith("#")) return [{ text: line }];
    if (line.includes("](")) {
      let at = 0;
      const parts = [];
      for (const m of line.matchAll(explicit)) {
        parts.push(
          { text: line.slice(at, m.index) },
          { text: m[1], href: targets.has(m[2]) ? m[2] : undefined },
        );
        at = m.index + m[0].length;
      }
      return [...parts, { text: line.slice(at) }];
    }
    if (added < 4 && !line.includes("://"))
      for (const [href, name] of choices) {
        if (used.has(href)) continue;
        const i = line.toLowerCase().indexOf(name.toLowerCase()),
          end = i + name.length;
        if (
          i < 0 ||
          /[\p{L}\p{N}_]/u.test((line[i - 1] || "") + (line[end] || ""))
        )
          continue;
        used.add(href);
        added++;
        return [
          { text: line.slice(0, i) },
          { text: line.slice(i, end), href },
          { text: line.slice(end) },
        ];
      }
    return [{ text: line }];
  });
}
