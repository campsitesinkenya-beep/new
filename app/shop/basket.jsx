"use client";
import { useState, useSyncExternalStore } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Check,
  Minus,
  Plus,
  ShoppingBag,
  Trash2,
} from "lucide-react";
import { picture } from "../../lib/pictures";
import {
  BASKET,
  ksh,
  MAX_QTY,
  parseBasket,
  price,
  setQty,
} from "../../lib/shop";

let spare = "[]"; // Used when the browser does not allow saving.
const listeners = new Set();
const snap = () => {
  try {
    return localStorage.getItem(BASKET) || "[]";
  } catch {
    return spare;
  }
};
function watch(fn) {
  listeners.add(fn);
  addEventListener("storage", fn);
  return () => {
    listeners.delete(fn);
    removeEventListener("storage", fn);
  };
}
export function saveBasket(list) {
  spare = JSON.stringify(list);
  try {
    localStorage.setItem(BASKET, spare);
  } catch {}
  listeners.forEach((fn) => fn());
}
export const useBasket = () =>
  parseBasket(useSyncExternalStore(watch, snap, () => "[]"));
export const useCount = () => useBasket().reduce((n, x) => n + x.qty, 0);
const never = () => () => {};
// False until the page has read the basket saved on this device.
export const useReady = () =>
  useSyncExternalStore(
    never,
    () => true,
    () => false,
  );

export function ShopBar() {
  const count = useCount();
  return (
    <div className="shop-bar">
      <Link href="/shop" prefetch={false}>
        Camping gear shop
      </Link>
      <Link className="shop-bag" href="/shop/basket" prefetch={false}>
        <ShoppingBag size={19} aria-hidden="true" /> Basket
        {count > 0 && <b>{count}</b>}
      </Link>
    </div>
  );
}

export function Quantity({ value, max, set, name }) {
  const most = Math.min(MAX_QTY, max);
  return (
    <div className="shop-qty" role="group" aria-label={"How many: " + name}>
      <button
        type="button"
        aria-label="One less"
        disabled={value <= 1}
        onClick={() => set(value - 1)}
      >
        <Minus size={17} aria-hidden="true" />
      </button>
      <output aria-live="polite">{value}</output>
      <button
        type="button"
        aria-label="One more"
        disabled={value >= most}
        onClick={() => set(value + 1)}
      >
        <Plus size={17} aria-hidden="true" />
      </button>
    </div>
  );
}

export function AddToBasket({ product, open }) {
  const list = useBasket(),
    [qty, set] = useState(1),
    [added, tell] = useState(false);
  const held = list.find((x) => x.id === product.id)?.qty || 0;
  const left = Math.min(MAX_QTY, product.stock) - held;
  if (!open)
    return (
      <p className="shop-note">The shop is not open yet. Come back soon.</p>
    );
  return (
    <div className="shop-add">
      {left > 0 ? (
        <>
          <Quantity
            name={product.name}
            value={Math.min(qty, left)}
            max={left}
            set={set}
          />
          <button
            type="button"
            className="btn orange"
            onClick={() => {
              saveBasket(setQty(list, product.id, held + Math.min(qty, left)));
              set(1);
              tell(true);
            }}
          >
            <ShoppingBag size={18} aria-hidden="true" /> Add to basket
          </button>
        </>
      ) : (
        <p className="shop-note">You have all we can sell you right now.</p>
      )}
      {(added || held > 0) && (
        <p className="shop-added" role="status">
          <Check size={18} aria-hidden="true" /> {held} in your basket.{" "}
          <Link href="/shop/basket">See basket</Link>
        </p>
      )}
    </div>
  );
}

export function BasketView({ products, shop }) {
  const list = useBasket(),
    ready = useReady();
  const { lines, subtotal, ok } = price(list, products);
  if (!ready) return <p role="status">Opening your basket…</p>;
  if (!lines.length)
    return (
      <div className="shop-empty">
        <ShoppingBag size={34} aria-hidden="true" />
        <h2>Your basket is empty</h2>
        <p>Find something for your next camping trip.</p>
        <Link className="btn" href="/shop">
          Go to the shop <ArrowRight size={17} aria-hidden="true" />
        </Link>
      </div>
    );
  const more = shop.free_over ? shop.free_over - subtotal : 0;
  return (
    <div className="shop-columns">
      <ul className="shop-lines">
        {lines.map(({ id, qty, product, problem, sum }) => (
          <li key={id}>
            {product?.image ? (
              <img
                {...picture(product.image, "110px")}
                alt=""
                width="110"
                height="110"
              />
            ) : (
              <span className="shop-blank" />
            )}
            <div>
              {product ? (
                <Link href={"/shop/" + product.slug}>{product.name}</Link>
              ) : (
                <b>An item we stopped selling</b>
              )}
              {product?.price > 0 && <small>{ksh(product.price)} each</small>}
              {problem && <p className="field-error">{problem}</p>}
              <div className="shop-line-tools">
                {product?.stock > 0 && product.price > 0 && (
                  <Quantity
                    name={product.name}
                    value={qty}
                    max={product.stock}
                    set={(n) =>
                      saveBasket(setQty(list, id, Math.min(n, product.stock)))
                    }
                  />
                )}
                <button
                  type="button"
                  className="text-button"
                  aria-label={"Remove " + (product?.name || "this item")}
                  onClick={() => saveBasket(setQty(list, id, 0))}
                >
                  <Trash2 size={17} aria-hidden="true" /> Remove
                </button>
              </div>
            </div>
            <strong>{sum > 0 && ksh(sum)}</strong>
          </li>
        ))}
      </ul>
      <aside className="shop-sum">
        <h2>Total so far</h2>
        <p className="shop-row">
          <span>Items</span> <b>{ksh(subtotal)}</b>
        </p>
        <p>
          <small>We add delivery on the next page.</small>
        </p>
        {more > 0 && (
          <p>
            <small>Spend {ksh(more)} more and delivery is free.</small>
          </p>
        )}
        {!shop.open ? (
          <p className="shop-note">The shop is closed right now.</p>
        ) : ok ? (
          <Link className="btn orange" href="/shop/checkout">
            Go to checkout <ArrowRight size={18} aria-hidden="true" />
          </Link>
        ) : (
          <p className="shop-note">
            Fix the items in red, then go to checkout.
          </p>
        )}
        <Link className="shop-back" href="/shop">
          Keep shopping
        </Link>
      </aside>
    </div>
  );
}
