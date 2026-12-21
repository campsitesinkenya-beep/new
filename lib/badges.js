import { db } from "./data.js";

export const MAX_BADGES = 4;
export const shapes = ["shield", "circle", "hexagon", "arch"];
// Colour pairs for the cloth and the thread that read well together.
export const colours = [
  ["Forest", "#173f28", "#ffca53"],
  ["Ember", "#a94114", "#ffd9a0"],
  ["Night", "#1d2f52", "#ffe2a3"],
  ["Sunrise", "#c9471b", "#fff0c9"],
  ["Earth", "#7a4a1c", "#ffdf9e"],
  ["Leaf", "#3f7a3a", "#e7f3c8"],
  ["Plum", "#5a2f5e", "#ffd2e0"],
  ["Lake", "#176a80", "#d8f3f2"],
];
export const slugify = (name) =>
  name
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^[^a-z]+|-+$/g, "")
    .slice(0, 40);
// WCAG contrast between two #rrggbb colours.
export function contrast(a, b) {
  const light = (hex) =>
    [1, 3, 5]
      .map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
      .map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4))
      .reduce((sum, v, i) => sum + v * [0.2126, 0.7152, 0.0722][i], 0);
  const [x, y] = [light(a), light(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
}
export function badgeProblem(v) {
  if (v.name.trim().length < 2) return "Give the badge a name.";
  if (v.about.trim().length < 5) return "Say what the badge means.";
  if (contrast(v.back, v.front) < 3)
    return "Those two colours are too close. Pick a lighter thread or a darker cloth.";
  return "";
}
// Groups award rows by camp, in the order the team chose.
export function group(rows, list) {
  const known = new Map((list || []).map((b) => [b.slug, b]));
  const camps = new Map();
  for (const { badges, ...row } of rows) {
    const badge = badges || known.get(row.badge);
    if (!badge || badge.active === false) continue;
    if (!camps.has(row.campsite_id)) camps.set(row.campsite_id, []);
    camps.get(row.campsite_id).push({ ...badge, ...row });
  }
  for (const awards of camps.values())
    awards.sort((a, b) => a.sort - b.sort || a.name.localeCompare(b.name));
  return camps;
}
// Which of the chosen camps can take a badge, and why the others cannot.
export function split(ids, badge, awards) {
  const held = new Map();
  for (const a of awards) {
    if (!held.has(a.campsite_id)) held.set(a.campsite_id, new Set());
    held.get(a.campsite_id).add(a.badge);
  }
  const has = ids.filter((id) => held.get(id)?.has(badge));
  const full = ids.filter(
    (id) => !held.get(id)?.has(badge) && held.get(id)?.size >= MAX_BADGES,
  );
  const skip = new Set([...has, ...full]);
  return { ready: ids.filter((id) => !skip.has(id)), has, full };
}
// Pages still load if badges are unavailable.
export async function badgesFor(ids) {
  if (!ids.length) return new Map();
  const { data, error } = await db
    .from("campsite_badges")
    .select(
      "campsite_id,badge,note,awarded_at,badges(slug,name,about,shape,art,back,front,sort,active)",
    )
    .in("campsite_id", ids);
  if (error) {
    console.error("Badges unavailable", error.code);
    return new Map();
  }
  return group(data);
}
