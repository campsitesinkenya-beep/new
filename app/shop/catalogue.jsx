import Link from "next/link";
import { Search } from "lucide-react";
import ProductCards from "./cards";

const orders = {
  low: ["Lowest price", (a, b) => (a.price ?? 1e9) - (b.price ?? 1e9)],
  high: ["Highest price", (a, b) => (b.price ?? 0) - (a.price ?? 0)],
};
export default function Catalogue({ data, p, category, path }) {
  const q = typeof p.q === "string" ? p.q.trim().slice(0, 80) : "",
    sort = Object.hasOwn(orders, p.sort) ? p.sort : "";
  let list = data.products.filter(
    (x) => !category || x.shop_categories?.slug === category.slug,
  );
  if (q)
    list = list.filter((x) =>
      [x.name, x.summary, x.shop_categories?.name]
        .join(" ")
        .toLowerCase()
        .includes(q.toLowerCase()),
    );
  if (sort) list = [...list].sort(orders[sort][1]);
  else if (!q)
    list = [...list].sort(
      (a, b) => (b.featured ? 1 : 0) - (a.featured ? 1 : 0),
    );
  return (
    <main className="shop-main">
      <div className="shop-title">
        <h1>{category ? category.name : "Camping gear shop"}</h1>
        <p>
          {category?.intro ||
            "Gear for your next night outdoors, sold by our own team."}
        </p>
        {!data.shop.open && (
          <p className="shop-note">
            We are getting the shop ready. You can look around now and buy soon.
          </p>
        )}
      </div>
      {data.categories.length > 1 && (
        <nav className="shop-shelves" aria-label="Kinds of gear">
          <Link href="/shop" aria-current={category ? undefined : "page"}>
            All gear
          </Link>
          {data.categories.map((c) => (
            <Link
              key={c.slug}
              href={"/shop/category/" + c.slug}
              aria-current={category?.slug === c.slug ? "page" : undefined}
            >
              {c.name} <small>{c.n}</small>
            </Link>
          ))}
        </nav>
      )}
      <form className="shop-tools" action={path}>
        <label>
          <span className="sr-only">Search the shop</span>
          <Search size={18} aria-hidden="true" />
          <input
            type="search"
            name="q"
            defaultValue={q}
            placeholder="Search the shop"
          />
        </label>
        <label>
          <span className="sr-only">Sort by</span>
          <select name="sort" defaultValue={sort}>
            <option value="">Our picks first</option>
            {Object.entries(orders).map(([key, [name]]) => (
              <option key={key} value={key}>
                {name}
              </option>
            ))}
          </select>
        </label>
        <button className="btn">Show</button>
      </form>
      {list.length ? (
        <ProductCards products={list} />
      ) : (
        <div className="shop-empty">
          <h2>{q ? "Nothing matches “" + q + "”" : "Nothing here yet"}</h2>
          <Link className="btn" href="/shop">
            See all gear
          </Link>
        </div>
      )}
    </main>
  );
}
