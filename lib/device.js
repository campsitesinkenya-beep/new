// Small lists kept in this browser only: recently viewed and saved camps.
export const RECENT = "ck-recent-v1";
export const SAVED = "ck-saved-v1";
const clean = (list) =>
  Array.isArray(list)
    ? list.filter(
        (x) =>
          typeof x?.id === "string" &&
          typeof x.name === "string" &&
          /^[a-z0-9-]+$/.test(x.slug || ""),
      )
    : [];
export function parse(raw) {
  try {
    return clean(JSON.parse(raw));
  } catch {
    return [];
  }
}
export function add(list, camp, max) {
  return [camp, ...list.filter((x) => x.id !== camp.id)].slice(0, max);
}
export function load(key) {
  try {
    return parse(localStorage.getItem(key));
  } catch {
    return [];
  }
}
export function store(key, list) {
  try {
    localStorage.setItem(key, JSON.stringify(list));
    window.dispatchEvent(new Event("ck-device"));
    return true;
  } catch {
    return false;
  }
}
export function watch(refresh) {
  window.addEventListener("ck-device", refresh);
  window.addEventListener("storage", refresh);
  return () => {
    window.removeEventListener("ck-device", refresh);
    window.removeEventListener("storage", refresh);
  };
}
// The few public details a camp card needs.
export const brief = (c, art) => ({
  id: c.id,
  slug: c.slug,
  name: c.name,
  place: [c.town, c.county].filter(Boolean).join(", "),
  art,
});
