"use client";
import { useRef, useState } from "react";
import Link from "next/link";
import { ArrowRight, Lock } from "lucide-react";
import { read } from "../../lib/basics";
import { account, call } from "../../lib/session";
import {
  deliveryFee,
  kenyanPhone,
  ksh,
  orderPath,
  price,
} from "../../lib/shop";
import { saveBasket, useBasket, useReady } from "./basket";

// Signed-in shoppers get the order in their account too.
async function place(p, request) {
  const signedIn = () => {
    try {
      return Object.keys(localStorage).some((k) => /^sb-.+-auth-token/.test(k));
    } catch {
      return false;
    }
  };
  if (!signedIn()) return call("shop_place_order", { p, request });
  const { db } = await account();
  return read(db.rpc("shop_place_order", { p, request }));
}
export const wakeMail = () =>
  fetch("/api/shop/mail", { method: "POST", keepalive: true }).catch(() => {});
export async function pay(order, action) {
  const response = await fetch("/api/shop/pay", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ order: orderPath(order).split("#")[1], action }),
  });
  return response.json();
}
export default function Checkout({ products, areas, shop, online }) {
  const list = useBasket(),
    ready = useReady(),
    request = useRef(null);
  const places = [
    ...areas,
    ...(shop.pickup
      ? [
          {
            id: "pickup",
            name: "Collect it yourself",
            fee: 0,
            time: shop.pickup,
          },
        ]
      : []),
  ];
  const [to, deliver] = useState(places.length === 1 ? places[0].id : ""),
    [method, choose] = useState(
      online ? "online" : shop.pay_on_delivery ? "delivery" : "",
    ),
    [error, say] = useState(""),
    [busy, wait] = useState(false),
    [done, finish] = useState(false);
  const { lines, subtotal, ok } = price(list, products);
  const area = places.find((a) => a.id === to);
  const fee = deliveryFee(area, subtotal, shop);
  const total = subtotal + fee;

  async function submit(e) {
    e.preventDefault();
    if (busy) return;
    const v = Object.fromEntries(new FormData(e.currentTarget));
    if (!area) return say("Choose where to deliver your order.");
    if (!kenyanPhone(v.phone))
      return say("Enter a Kenyan phone number, like 0712 345 678.");
    wait(true);
    say("");
    try {
      const order = await place(
        {
          name: v.name,
          phone: v.phone,
          email: v.email,
          address: v.address,
          note: v.note,
          area: to,
          method,
          total,
          items: list,
        },
        (request.current ??= crypto.randomUUID()),
      );
      finish(true);
      saveBasket([]);
      wakeMail();
      let next = orderPath(order);
      if (method === "online") {
        const result = await pay(order, "start").catch(() => null);
        if (result?.checkout) next = result.checkout;
      }
      location.assign(next);
    } catch (err) {
      say(err.message);
      wait(false);
    }
  }
  if (!ready) return <p role="status">Opening your basket…</p>;
  if (done)
    return (
      <p className="shop-empty" role="status">
        We got your order. Opening the next page…
      </p>
    );
  if (!shop.open)
    return <p className="shop-note">The shop is closed right now.</p>;
  if (!ok)
    return (
      <div className="shop-empty">
        <h2>
          {lines.length
            ? "Something in your basket needs a look"
            : "Your basket is empty"}
        </h2>
        <Link className="btn" href={lines.length ? "/shop/basket" : "/shop"}>
          {lines.length ? "Open basket" : "Go to the shop"}{" "}
          <ArrowRight size={17} aria-hidden="true" />
        </Link>
      </div>
    );
  return (
    <form className="shop-columns shop-form" onSubmit={submit}>
      <div>
        <fieldset>
          <legend>1. Who is it for?</legend>
          <label>
            Your name
            <input
              name="name"
              autoComplete="name"
              required
              minLength={2}
              maxLength={80}
            />
          </label>
          <label>
            Phone number
            <input
              name="phone"
              type="tel"
              autoComplete="tel"
              required
              placeholder="0712 345 678"
            />
            <small>We call this number about the delivery.</small>
          </label>
          <label>
            {method === "online" ? "Email" : "Email (if you have one)"}
            <input
              name="email"
              type="email"
              autoComplete="email"
              required={method === "online"}
              maxLength={254}
            />
            <small>
              {method === "online"
                ? "Paystack sends your payment receipt here."
                : "So you have a copy of your order."}
            </small>
          </label>
        </fieldset>
        <fieldset>
          <legend>2. Where should it go?</legend>
          <div className="shop-choices">
            {places.map((a) => (
              <label key={a.id}>
                <input
                  type="radio"
                  name="place"
                  checked={to === a.id}
                  onChange={() => deliver(a.id)}
                  required
                />
                <span>
                  <b>{a.name}</b>
                  {a.time && <small>{a.time}</small>}
                </span>
                <b>
                  {deliveryFee(a, subtotal, shop)
                    ? ksh(deliveryFee(a, subtotal, shop))
                    : "Free"}
                </b>
              </label>
            ))}
          </div>
          {area && area.id !== "pickup" && (
            <label>
              Street, building or stage
              <textarea
                name="address"
                autoComplete="street-address"
                rows={2}
                required
                minLength={5}
                maxLength={300}
              />
            </label>
          )}
          <label>
            Anything we should know? (optional)
            <textarea name="note" rows={2} maxLength={500} />
          </label>
        </fieldset>
        <fieldset>
          <legend>3. How do you want to pay?</legend>
          <div className="shop-choices">
            {online && (
              <label>
                <input
                  type="radio"
                  name="pay"
                  checked={method === "online"}
                  onChange={() => choose("online")}
                />
                <span>
                  <b>Pay now</b>
                  <small>M-PESA or card, safely with Paystack</small>
                </span>
              </label>
            )}
            {shop.pay_on_delivery && (
              <label>
                <input
                  type="radio"
                  name="pay"
                  checked={method === "delivery"}
                  onChange={() => choose("delivery")}
                />
                <span>
                  <b>Pay when you get it</b>
                  <small>Check your order first, then pay</small>
                </span>
              </label>
            )}
            {!method && (
              <p className="shop-note">
                There is no way to pay right now. Please try again later.
              </p>
            )}
          </div>
        </fieldset>
      </div>
      <aside className="shop-sum">
        <h2>Your order</h2>
        <ul>
          {lines.map((l) => (
            <li className="shop-row" key={l.id}>
              <span>
                {l.qty} × {l.product.name}
              </span>
              <b>{ksh(l.sum)}</b>
            </li>
          ))}
        </ul>
        <p className="shop-row">
          <span>Delivery</span>
          <b>{!area ? "Choose a place" : fee ? ksh(fee) : "Free"}</b>
        </p>
        <p className="shop-row is-total">
          <span>Total</span> <b>{ksh(total)}</b>
        </p>
        {error && (
          <p className="field-error" role="alert">
            {error}
          </p>
        )}
        <button className="btn orange" type="submit" disabled={!method || busy}>
          {busy ? (
            "Sending your order…"
          ) : method === "online" ? (
            <>
              <Lock size={17} aria-hidden="true" /> Pay {ksh(total)}
            </>
          ) : (
            "Place my order"
          )}
        </button>
        <p>
          <small>
            By ordering you agree to our <a href="/terms">terms</a> and{" "}
            <a href="/shop/returns">returns policy</a>.
          </small>
        </p>
      </aside>
    </form>
  );
}
