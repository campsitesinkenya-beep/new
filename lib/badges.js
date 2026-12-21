import { db } from "./data.js";

// Each badge: name, what it tells a camper, and its patch shape and colours.
export const badges = [
  [
    "top-pick",
    "Top pick",
    "One of our team’s favourite camps in Kenya.",
    "shield",
    "#173f28",
    "#ffca53",
  ],
  [
    "warm-welcome",
    "Warm welcome",
    "Hosts who look after their guests.",
    "circle",
    "#a94114",
    "#ffd9a0",
  ],
  [
    "stargazer",
    "Stargazer",
    "Dark skies and open views at night.",
    "hexagon",
    "#1d2f52",
    "#ffe2a3",
  ],
  [
    "sunrise-view",
    "Sunrise view",
    "Worth setting an alarm for.",
    "arch",
    "#f4622a",
    "#fff0c9",
  ],
  [
    "wild-neighbour",
    "Wild neighbours",
    "Wildlife is part of the stay.",
    "shield",
    "#7a4a1c",
    "#ffdf9e",
  ],
  [
    "family-favourite",
    "Family favourite",
    "Easy and fun with children.",
    "circle",
    "#186746",
    "#ffca53",
  ],
  [
    "green-camp",
    "Green camp",
    "Goes further to care for nature.",
    "hexagon",
    "#3f7a3a",
    "#e7f3c8",
  ],
  [
    "hidden-gem",
    "Hidden gem",
    "Few people know it yet.",
    "arch",
    "#5a2f5e",
    "#ffd2e0",
  ],
  [
    "waterside",
    "By the water",
    "A lake, river or beach at your feet.",
    "circle",
    "#176a80",
    "#d8f3f2",
  ],
  [
    "trailhead",
    "Trailhead",
    "Good walks start right here.",
    "arch",
    "#4b5a2a",
    "#f3e6b8",
  ],
].map(([slug, name, about, shape, back, front]) => ({
  slug,
  name,
  about,
  shape,
  back,
  front,
}));
export const MAX_BADGES = 4;
const order = new Map(badges.map((b, i) => [b.slug, i]));
// Groups award rows by camp, in display order, skipping unknown badges.
export function group(rows) {
  const camps = new Map();
  for (const row of rows) {
    if (!order.has(row.badge)) continue;
    const list = camps.get(row.campsite_id) || [];
    list.push({ ...badges[order.get(row.badge)], ...row });
    camps.set(row.campsite_id, list);
  }
  for (const list of camps.values())
    list.sort((a, b) => order.get(a.slug) - order.get(b.slug));
  return camps;
}
// Pages still load if badges are unavailable.
export async function badgesFor(ids) {
  if (!ids.length) return new Map();
  const { data, error } = await db
    .from("campsite_badges")
    .select("campsite_id,badge,note,awarded_at")
    .in("campsite_id", ids);
  if (error) {
    console.error("Badges unavailable", error.code);
    return new Map();
  }
  return group(data);
}
