import { SHARE } from "./brand.js";
import { origin } from "./seo.js";
// Search engines are only let in once the shop is really selling.
export function shopMeta({ title, description, path, open, image }) {
  const base = origin();
  const url = base + path;
  return {
    title,
    description,
    robots: { index: Boolean(base && open), follow: true },
    ...(base && open
      ? {
          alternates: { canonical: url },
          openGraph: {
            title,
            description,
            url,
            siteName: "Campsites in Kenya",
            images: [image || SHARE],
          },
        }
      : {}),
  };
}
export const privatePage = (title) => ({
  title,
  robots: { index: false, follow: false },
  referrer: "no-referrer",
});
