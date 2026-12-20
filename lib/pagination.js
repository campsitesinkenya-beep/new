export const PAGE_SIZE = 12;
export const MAX_OFFSET = 100000;

export function pageOffset(value) {
  if (typeof value !== "string" || !/^\d+$/.test(value)) return 0;
  const offset = Number(value);
  return offset <= MAX_OFFSET && offset % PAGE_SIZE === 0 ? offset : 0;
}

export function pageHref(path, page, params = {}, anchor = "") {
  const query = new URLSearchParams(params);
  query.delete("offset");
  if (page > 1) query.set("offset", String((page - 1) * PAGE_SIZE));
  return path + (query.size ? "?" + query : "") + anchor;
}
