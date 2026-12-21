// Widths made by scripts/pictures.mjs for every picture the site owns.
const four = (name, widths) =>
  Object.fromEntries([0, 1, 2, 3].map((i) => [name + "-" + i, widths]));
export const SIZES = {
  sunset: [960, 1440, 2048],
  "sunset-phone": [480, 828],
  sagana: [780, 1560],
  "kenya-horizon": [800, 1600],
  ...four("county-view", [320, 480, 640]),
  ...four("area", [320, 480, 720]),
  ...four("camp", [640, 900, 1254]),
  ...four("kit", [160, 320]),
  "kit-banner-0": [480, 960],
  "kit-banner-1": [480, 960],
};
// Wikimedia only makes a few set widths, so the choices match those.
function remote(url, sizes) {
  const [, base, most] =
    /^(https:\/\/commons\..+\?width=)(\d+)$/.exec(url) || [];
  if (!base) return { src: url };
  const widths = [330, 500, 960, 1280].filter((w) => w <= most);
  return {
    src: url,
    srcSet: widths.map((w) => base + w + " " + w + "w").join(", "),
    sizes,
  };
}
// Picture settings for <img>. Browsers pick the smallest copy that looks sharp.
export function picture(url, sizes = "100vw") {
  const name = /^\/([a-z0-9-]+)\.webp$/.exec(url || "")?.[1];
  const widths = SIZES[name];
  if (!widths) return remote(url, sizes);
  const at = (w) => "/img/" + name + "-" + w + ".webp";
  return {
    src: at(widths[Math.min(1, widths.length - 1)]),
    srcSet: widths.map((w) => at(w) + " " + w + "w").join(", "),
    sizes,
  };
}
export const CARD = "(max-width: 620px) 92vw, (max-width: 1100px) 46vw, 400px";
export const TILE = "(max-width: 620px) 46vw, 320px";
