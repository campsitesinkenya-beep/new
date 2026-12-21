import { db, read } from "./data.js";
import { settings } from "./shop.js";

const fields =
  "id,slug,name,summary,body,care,price,was_price,stock,images,specs,featured,sort,status,updated_at,shop_categories(slug,name)";
// The shop pages still open before the shop tables have been added.
const waiting = (e) => ["42P01", "PGRST205"].includes(e.code);
const starter = [
  [
    "two-person-tent",
    "Two-person tent",
    "A small tent for two people on a weekend trip.",
  ],
  [
    "hiking-backpack",
    "Hiking backpack",
    "A hiking bag with room for water, warm clothes and a weekend kit.",
  ],
  [
    "dry-bag",
    "Dry bag",
    "A bag that rolls shut and keeps your spare clothes dry.",
  ],
  [
    "camp-kettle",
    "Camp kettle",
    "A kettle to boil water and make tea outdoors.",
  ],
].map(([slug, name, summary], i) => ({
  id: slug,
  slug,
  name,
  summary,
  price: null,
  stock: 0,
  images: [{ url: "/kit-" + i + ".webp", alt: name }],
  specs: [],
}));
export const starters = starter.map((p) => p.slug);
export async function shopData() {
  try {
    const [products, categories, areas, setup] = await Promise.all([
      read(
        db
          .from("shop_products")
          .select(fields)
          .eq("status", "published")
          .order("sort")
          .order("name")
          .limit(500),
      ),
      read(db.from("shop_categories").select("slug,name,intro").order("sort")),
      read(
        db
          .from("shop_areas")
          .select("id,name,fee,time")
          .eq("active", true)
          .order("sort")
          .order("fee"),
      ),
      read(
        db
          .from("site_settings")
          .select("value")
          .eq("key", "shop")
          .maybeSingle(),
      ),
    ]);
    return {
      products,
      // Shelves with nothing on them are left out.
      categories: categories
        .map((c) => ({
          ...c,
          n: products.filter((p) => p.shop_categories?.slug === c.slug).length,
        }))
        .filter((c) => c.n),
      areas,
      shop: settings(setup?.value),
    };
  } catch (e) {
    if (!waiting(e)) throw e;
    return {
      products: starter,
      categories: [],
      areas: [],
      shop: settings(),
    };
  }
}
// Only what the basket needs, to keep the page small.
export const forBasket = (products) =>
  products.map(({ id, slug, name, price, stock, images }) => ({
    id,
    slug,
    name,
    price,
    stock,
    image: images[0]?.url,
  }));
