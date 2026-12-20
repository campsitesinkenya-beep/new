import { sitemap } from "../../lib/sitemaps.js";
export const dynamic = "force-dynamic";
export function GET() {
  return sitemap("constituencies");
}
