// Raise the number whenever a logo file changes, so browsers fetch it again.
const version = "?v=3";
export const LOGO = "/brand/campsites-in-kenya.svg" + version;
export const LOGO_LIGHT = "/brand/campsites-in-kenya-light.svg" + version;
export const ICON = "/brand/campsites-in-kenya-icon.svg" + version;
export const ICON_PNG = "/brand/campsites-in-kenya-icon.png" + version;
export const FIRE = "/SVG/fire.svg" + version;
export const branded = (file) => file + version;
// The picture shown when a page is shared on WhatsApp, Facebook or X.
export const SHARE = {
  url: "/brand/share.jpg" + version,
  width: 1200,
  height: 630,
  alt: "Campsites in Kenya",
};
