import { notFound, redirect } from "next/navigation";
import { PackageCheck, Truck, Undo2 } from "lucide-react";
import Breadcrumbs from "../../breadcrumbs";
import ProductCards, { Price } from "../cards";
import ProductPhotos from "../photos";
import { AddToBasket } from "../basket";
import { shopData, starters } from "../../../lib/shop-data";
import { shopMeta } from "../../../lib/shop-meta";
import { canBuy, ksh, stockNote } from "../../../lib/shop";
import { jsonLd, origin } from "../../../lib/seo";

const find = async (params) => {
  const [data, { slug }] = await Promise.all([shopData(), params]);
  const product = data.products.find((p) => p.slug === slug);
  // The home page links to these, also when they are off sale.
  if (!product && starters.includes(slug)) redirect("/shop");
  if (!product) notFound();
  return { data, product, path: "/shop/" + slug };
};
const absolute = (url, base) => (url.startsWith("/") ? base + url : url);
export async function generateMetadata({ params }) {
  const { data, product, path } = await find(params);
  const base = origin();
  return shopMeta({
    title: product.name,
    description:
      product.summary +
      (product.price ? " " + ksh(product.price) + "." : "") +
      " From the Campsites in Kenya gear shop.",
    path,
    open: data.shop.open,
    image:
      base && product.images[0]
        ? absolute(product.images[0].url, base)
        : undefined,
  });
}
export default async function Product({ params }) {
  const { data, product: p, path } = await find(params);
  const { shop, areas } = data,
    shelf = p.shop_categories,
    base = shop.open && origin();
  const more = data.products
    .filter((x) => x.id !== p.id)
    .sort(
      (a, b) =>
        (b.shop_categories?.slug === shelf?.slug) -
        (a.shop_categories?.slug === shelf?.slug),
    )
    .slice(0, 4);
  const fees = areas.map((a) => a.fee);
  return (
    <>
      <Breadcrumbs
        links={[
          ["Home", "/"],
          ["Gear shop", "/shop"],
          ...(shelf ? [[shelf.name, "/shop/category/" + shelf.slug]] : []),
          [p.name, path],
        ]}
      />
      <main className="shop-main">
        <div className="shop-product">
          <ProductPhotos images={p.images} name={p.name} />
          <div>
            <h1>{p.name}</h1>
            <p className="shop-lede">{p.summary}</p>
            <Price product={p} />
            {p.price > 0 && (
              <p className="shop-stock" data-out={p.stock < 1 ? "" : undefined}>
                {stockNote(p)}
              </p>
            )}
            {canBuy(p) ? (
              <AddToBasket
                product={{ id: p.id, name: p.name, stock: p.stock }}
                open={shop.open}
              />
            ) : (
              <a
                className="btn"
                href={
                  "mailto:campsitesinkenya@gmail.com?subject=" +
                  encodeURIComponent("Gear shop question: " + p.name)
                }
              >
                Ask about this item
              </a>
            )}
            <ul className="shop-promises">
              {(areas.length > 0 || shop.pickup) && (
                <li>
                  <Truck size={20} aria-hidden="true" />
                  <span>
                    {areas.length > 0
                      ? Math.min(...fees)
                        ? "Delivery from " + ksh(Math.min(...fees)) + "."
                        : "Free delivery to some places."
                      : "Collect it yourself."}{" "}
                    <a href="/shop/delivery">See delivery</a>
                  </span>
                </li>
              )}
              {shop.returns_days && (
                <li>
                  <Undo2 size={20} aria-hidden="true" />
                  <span>
                    {shop.returns_days} days to send it back.{" "}
                    <a href="/shop/returns">How returns work</a>
                  </span>
                </li>
              )}
              {shop.pay_on_delivery && (
                <li>
                  <PackageCheck size={20} aria-hidden="true" />
                  <span>You can pay when you get it.</span>
                </li>
              )}
            </ul>
          </div>
        </div>
        {(p.body || p.specs.length > 0 || p.care) && (
          <div className="shop-details">
            {p.body && (
              <section>
                <h2>About this item</h2>
                {p.body.split(/\n{2,}/).map((x) => (
                  <p key={x}>{x}</p>
                ))}
              </section>
            )}
            {p.specs.length > 0 && (
              <section>
                <h2>Size and details</h2>
                <dl>
                  {p.specs.map(([name, value]) => (
                    <div key={name}>
                      <dt>{name}</dt>
                      <dd>{value}</dd>
                    </div>
                  ))}
                </dl>
              </section>
            )}
            {p.care && (
              <section>
                <h2>How to look after it</h2>
                <p>{p.care}</p>
              </section>
            )}
          </div>
        )}
        {more.length > 0 && (
          <section className="shop-more">
            <h2>You may also need</h2>
            <ProductCards products={more} />
          </section>
        )}
        {base && p.price > 0 && (
          <script
            type="application/ld+json"
            dangerouslySetInnerHTML={{
              __html: jsonLd({
                "@context": "https://schema.org",
                "@type": "Product",
                name: p.name,
                description: p.summary,
                sku: p.slug,
                ...(p.images.length
                  ? { image: p.images.map((x) => absolute(x.url, base)) }
                  : {}),
                ...(shelf ? { category: shelf.name } : {}),
                offers: {
                  "@type": "Offer",
                  url: base + path,
                  priceCurrency: "KES",
                  price: p.price,
                  availability:
                    "https://schema.org/" +
                    (p.stock > 0 ? "InStock" : "OutOfStock"),
                  seller: { "@id": base + "/#organization" },
                },
              }),
            }}
          />
        )}
      </main>
    </>
  );
}
