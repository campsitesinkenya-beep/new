import { overlap } from "./editorial.js";
import { sign } from "node:crypto";
import { groups } from "./seo.js";
export function permitted(role, suspended) {
  return suspended === false && ["admin", "super_admin"].includes(role);
}
export function googleRequest(action, path, site, property = site + "/") {
  const base = new URL(site);
  if (
    property !== site + "/" &&
    property !== "sc-domain:" + base.hostname.replace(/^www\./, "")
  )
    throw Error("property");
  if (action === "performance") {
    const date = (days) =>
      new Date(Date.now() - days * 86400000).toISOString().slice(0, 10);
    return {
      url:
        "https://www.googleapis.com/webmasters/v3/sites/" +
        encodeURIComponent(property) +
        "/searchAnalytics/query",
      method: "POST",
      body: JSON.stringify({
        startDate: date(30),
        endDate: date(3),
        dimensions: ["query", "page"],
        type: "web",
        rowLimit: 1000,
      }),
    };
  }
  const sitemap = site + "/sitemap.xml";
  if (action === "submit" || action === "status")
    return {
      url:
        "https://www.googleapis.com/webmasters/v3/sites/" +
        encodeURIComponent(property) +
        "/sitemaps/" +
        encodeURIComponent(sitemap),
      method: action === "submit" ? "PUT" : "GET",
    };
  if (
    action !== "inspect" ||
    typeof path !== "string" ||
    !path.trim() ||
    path.length > 2048
  )
    throw Error("path");
  const u = new URL(path, site);
  const [, section, slug, ...rest] = u.pathname.split("/");
  if (
    u.origin !== site ||
    u.username ||
    u.password ||
    u.search ||
    u.hash ||
    rest.length ||
    (u.pathname !== "/" &&
      (!groups.slice(1).includes(section) ||
        (slug !== undefined && !/^[a-z0-9_-]+$/i.test(slug))))
  )
    throw Error("path");
  return {
    url: "https://searchconsole.googleapis.com/v1/urlInspection/index:inspect",
    method: "POST",
    body: JSON.stringify({
      inspectionUrl: u.href,
      siteUrl: property,
      languageCode: "en-US",
    }),
  };
}
const tokenUrl = "https://oauth2.googleapis.com/token";
const encode = (obj) => Buffer.from(JSON.stringify(obj)).toString("base64url");
export async function callGoogle(request, credentials, send = fetch) {
  const { client_email, private_key } = JSON.parse(credentials);
  const iat = Math.floor(Date.now() / 1000);
  const message =
    encode({ alg: "RS256", typ: "JWT" }) +
    "." +
    encode({
      iss: client_email,
      scope: "https://www.googleapis.com/auth/webmasters",
      aud: tokenUrl,
      iat,
      exp: iat + 600,
    });
  const assertion =
    message +
    "." +
    sign("RSA-SHA256", Buffer.from(message), private_key).toString("base64url");
  const options = () => ({
    redirect: "error",
    cache: "no-store",
    signal: AbortSignal.timeout(12000),
  });
  const auth = await send(tokenUrl, {
    ...options(),
    method: "POST",
    body: new URLSearchParams({
      grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
      assertion,
    }),
  });
  if (!auth.ok) throw Error("auth");
  const { access_token } = await auth.json();
  if (!access_token) throw Error("auth");
  const { url, ...init } = request;
  const result = await send(url, {
    ...options(),
    ...init,
    headers: {
      Authorization: "Bearer " + access_token,
      "Content-Type": "application/json",
    },
  });
  if (!result.ok)
    return {
      error:
        {
          403: "Check Search Console property access and enable the Search Console API.",
          404: "Property or sitemap not found. Check the property and sitemap submission.",
          429: "Google quota reached. Try again later.",
        }[result.status] ||
        "Google rejected the request. Check the property and URL.",
    };
  if (init.method === "PUT")
    return {
      Submission:
        "Google accepted the sitemap submission. Indexing is separate.",
    };
  const data = await result.json();
  if (url.endsWith("/searchAnalytics/query")) {
    const rows = data.rows || [];
    return { performance: rows, overlap: overlap(rows) };
  }
  if (init.method === "GET")
    return {
      Sitemap: data.path,
      Processing: data.isPending ? "Pending" : "Processed",
      "Last submitted": data.lastSubmitted,
      "Last downloaded": data.lastDownloaded,
      Errors: data.errors,
      Warnings: data.warnings,
    };
  const r = data.inspectionResult?.indexStatusResult || {};
  return {
    URL: JSON.parse(init.body).inspectionUrl,
    Verdict: r.verdict || "Unknown",
    Coverage: r.coverageState,
    "Last crawl": r.lastCrawlTime,
    "Google canonical": r.googleCanonical,
    "Declared canonical": r.userCanonical,
    "Page fetch": r.pageFetchState,
    Robots: r.robotsTxtState,
  };
}
