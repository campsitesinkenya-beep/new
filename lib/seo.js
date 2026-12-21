export const groups = [
  "pages",
  "campsites",
  "guides",
  "counties",
  "constituencies",
  "destinations",
  "camping-types",
];
export const SITE = "https://www.campsitesinkenya.co.ke";
// Pages point search engines at the live address unless SITE_INDEX is "off".
export function origin(
  value = process.env.SITE_URL ||
    (process.env.SITE_INDEX === "off" ? undefined : SITE),
) {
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
      .map((item) => {
        const { loc, lastmod } =
          typeof item === "string" ? { loc: item } : item;
        const safe = loc
          .replaceAll("&", "&amp;")
          .replaceAll("<", "&lt;")
          .replaceAll(">", "&gt;");
        return (
          "<" +
          tag +
          "><loc>" +
          safe +
          "</loc>" +
          (lastmod ? "<lastmod>" + lastmod.slice(0, 10) + "</lastmod>" : "") +
          "</" +
          tag +
          ">"
        );
      })
      .join("") +
    "</" +
    root +
    ">"
  );
}
export function jsonLd(value) {
  return JSON.stringify(value).replaceAll("<", "\\u003c");
}
