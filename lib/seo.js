export const groups = [
  "pages",
  "campsites",
  "guides",
  "counties",
  "constituencies",
  "destinations",
  "camping-types",
];
export function origin(value = process.env.SITE_URL) {
  try {
    const u = new URL(value);
    return u.protocol === "https:" &&
      u.pathname === "/" &&
      !u.search &&
      !u.hash &&
      !u.username &&
      !u.password &&
      u.hostname.includes(".") &&
      !/^(localhost|127\.)|\.local$/.test(u.hostname)
      ? u.origin
      : null;
  } catch {
    return null;
  }
}
export function available(counts, key, slug) {
  return Boolean(
    counts[key === "camping-types" ? "categories" : key]?.[slug] > 0 ||
    (key === "destinations" && counts.counties?.[slug] > 0),
  );
}
export function canonicalPath(path, offset = 0) {
  return path + (offset > 0 && offset % 12 === 0 ? "?offset=" + offset : "");
}
export function xml(urls, index = false) {
  const root = index ? "sitemapindex" : "urlset",
    tag = index ? "sitemap" : "url";
  return (
    '<?xml version="1.0" encoding="UTF-8"?>\n<' +
    root +
    ' xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' +
    urls
      .map(
        (url) =>
          "<" +
          tag +
          "><loc>" +
          url
            .replaceAll("&", "&amp;")
            .replaceAll("<", "&lt;")
            .replaceAll(">", "&gt;") +
          "</loc></" +
          tag +
          ">",
      )
      .join("\n") +
    "</" +
    root +
    ">"
  );
}
export function jsonLd(value) {
  return JSON.stringify(value).replaceAll("<", "\\u003c");
}
