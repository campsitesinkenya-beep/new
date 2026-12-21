// Picks the closest existing illustration for a guide.
const scenes = [
  [/beach|coast|diani|glamping|families|family/, "county-view-3"],
  [/naivasha|affordable|lake|weekend/, "county-view-1"],
  [/safety|checklist|time|tents-provided/, "county-view-2"],
];
export function guideArt(slug = "") {
  const scene = scenes.find(([words]) => words.test(slug));
  return "/" + (scene ? scene[1] : "county-view-0") + ".webp";
}
