import Breadcrumbs from "../breadcrumbs";
import Catalogue from "./catalogue";
import { shopData } from "../../lib/shop-data";
import { shopMeta } from "../../lib/shop-meta";
import { jsonLd, origin } from "../../lib/seo";

export async function generateMetadata({ searchParams }) {
  const [{ shop }, p] = await Promise.all([shopData(), searchParams]);
  return shopMeta({
    title: "Camping gear shop in Kenya",
    description:
      "Buy tents, bags, sleeping gear and camp kitchen items in Kenya. See prices and what is in stock, order online and follow your order online.",
    path: "/shop",
    open: shop.open && !Object.keys(p).length,
  });
}
export default async function Shop({ searchParams }) {
  const [data, p] = await Promise.all([shopData(), searchParams]);
  const base = data.shop.open && origin();
  return (
    <>
      <Breadcrumbs title="Gear shop" path="/shop" />
      <Catalogue data={data} p={p} path="/shop" />
      {base && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: jsonLd({
              "@context": "https://schema.org",
              "@type": "ItemList",
              itemListElement: data.products.map((x, i) => ({
                "@type": "ListItem",
                position: i + 1,
                name: x.name,
                url: base + "/shop/" + x.slug,
              })),
            }),
          }}
        />
      )}
    </>
  );
}
