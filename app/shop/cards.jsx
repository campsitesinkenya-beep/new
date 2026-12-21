import Link from "next/link";
import { picture } from "../../lib/pictures";
import { ksh, stockNote } from "../../lib/shop";

export function Price({ product: p }) {
  if (!p.price) return <span className="shop-price">Ask for the price</span>;
  return (
    <span className="shop-price">
      {ksh(p.price)}
      {p.was_price && (
        <del>
          <span className="sr-only">Was </span>
          {ksh(p.was_price)}
        </del>
      )}
    </span>
  );
}
export default function ProductCards({ products }) {
  return (
    <ul className="shop-cards">
      {products.map((p) => (
        <li key={p.id}>
          <Link href={"/shop/" + p.slug} prefetch={false}>
            <span className="shop-photo">
              {p.images[0] && (
                <img
                  {...picture(
                    p.images[0].url,
                    "(max-width: 760px) 46vw, 300px",
                  )}
                  alt={p.images[0].alt || p.name}
                  width="480"
                  height="480"
                  loading="lazy"
                />
              )}
              {p.was_price && <i>On offer</i>}
            </span>
            <b>{p.name}</b>
            <Price product={p} />
            {p.price > 0 && p.stock <= 5 && <small>{stockNote(p)}</small>}
          </Link>
        </li>
      ))}
    </ul>
  );
}
