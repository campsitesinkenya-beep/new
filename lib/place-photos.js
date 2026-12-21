const base = "https://places.googleapis.com/v1/";
// Caps paid lookups for this server process.
export function dailyLimit(max, now = Date.now) {
  let day = "",
    used = 0;
  return () => {
    const today = new Date(now()).toISOString().slice(0, 10);
    if (today !== day) {
      day = today;
      used = 0;
    }
    return ++used <= max;
  };
}
const web = (url) => (/^https:\/\//.test(url || "") ? url : undefined);
export async function placePhotos(id, key, send = fetch) {
  const call = async (path, headers = {}) => {
    const res = await send(base + path, {
      headers: { "X-Goog-Api-Key": key, ...headers },
      cache: "no-store",
      signal: AbortSignal.timeout(6000),
    });
    if (!res.ok) throw Error("Google returned " + res.status);
    return res.json();
  };
  const place = await call("places/" + encodeURIComponent(id), {
    "X-Goog-FieldMask": "photos,googleMapsUri",
  });
  const chosen = (place.photos || [])
    .filter((p) => /^places\/[\w-]+\/photos\/[\w-]+$/.test(p.name))
    .slice(0, 3);
  const photos = await Promise.all(
    chosen.map(async (p) => {
      const media = await call(
        p.name + "/media?maxWidthPx=1200&skipHttpRedirect=true",
      );
      const by = p.authorAttributions?.[0];
      const link = by?.uri?.startsWith("//") ? "https:" + by.uri : by?.uri;
      return { url: web(media.photoUri), by: by?.displayName, link: web(link) };
    }),
  );
  return {
    maps: web(place.googleMapsUri) || "https://www.google.com/maps",
    photos: photos.filter((p) => p.url),
  };
}
