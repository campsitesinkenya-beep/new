import { db } from "../../../lib/data";
import { dailyLimit, placePhotos } from "../../../lib/place-photos";

const allow = dailyLimit(Number(process.env.GOOGLE_PHOTOS_PER_DAY) || 300);
const headers = { "cache-control": "no-store", "x-robots-tag": "noindex" };
const none = () => new Response(null, { status: 204, headers });

export async function GET(req) {
  const key = process.env.GOOGLE_MAPS_API_KEY;
  const slug = new URL(req.url).searchParams.get("camp") || "";
  if (!key || !/^[a-z0-9-]{1,140}$/.test(slug)) return none();
  if (req.headers.get("sec-fetch-site") !== "same-origin") return none();
  try {
    const { data } = await db
      .from("campsites")
      .select("google_place_id")
      .eq("slug", slug)
      .eq("status", "published")
      .maybeSingle();
    if (!data?.google_place_id || !allow()) return none();
    const found = await placePhotos(data.google_place_id, key);
    return found.photos.length ? Response.json(found, { headers }) : none();
  } catch (e) {
    console.error("Google photos unavailable", e.name);
    return none();
  }
}
