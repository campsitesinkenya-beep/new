import { origin } from "../lib/seo";
export const dynamic = "force-dynamic";
export default function robots() {
  const base = origin();
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: [
        "/api/",
        "/account",
        "/login",
        "/register",
        "/forgot-password",
        "/sign-out",
      ],
    },
    sitemap: base ? base + "/sitemap.xml" : undefined,
  };
}
