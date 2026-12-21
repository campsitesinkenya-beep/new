"use client";
import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, Check, Copy, Phone, Printer, X } from "lucide-react";
import { picture } from "../../lib/pictures";
import { call } from "../../lib/session";
import {
  ksh,
  orderPath,
  parseOrder,
  payments,
  statusName,
  steps,
} from "../../lib/shop";
import { pay, wakeMail } from "./checkout";

const when = (d) =>
  new Date(d).toLocaleString("en-GB", {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Africa/Nairobi",
  });
const words = { paid: "Paid", refunded: "Refund", note: "Message" };

export default function Tracker({ shop }) {
  const [order, set] = useState(null),
    [msg, say] = useState(""),
    [loading, load] = useState(true),
    [busy, wait] = useState(false),
    [copied, copy] = useState(false);
  const open = useCallback(async () => {
    const link = parseOrder(location.hash);
    if (!link) {
      set(null);
      load(false);
      if (location.hash.length > 1)
        say("That link is not complete. Use your order number below.");
      return;
    }
    try {
      const get = () =>
        call("shop_track", { ref: link.ref, receipt: link.token });
      let found = await get();
      if (!found) say("We could not find that order. Check your link.");
      else if (
        found.method === "online" &&
        found.payment === "unpaid" &&
        found.mode
      ) {
        // The payment may have just gone through.
        const result = await pay(found, "check").catch(() => null);
        if (result?.paid) found = await get();
      }
      set(found);
    } catch (e) {
      say(e.message);
    } finally {
      load(false);
    }
  }, []);
  useEffect(() => {
    const again = () => {
      say("");
      open();
    };
    const first = setTimeout(open);
    addEventListener("hashchange", again);
    return () => {
      clearTimeout(first);
      removeEventListener("hashchange", again);
    };
  }, [open]);

  async function find(e) {
    e.preventDefault();
    const v = Object.fromEntries(new FormData(e.currentTarget));
    wait(true);
    say("");
    try {
      const found = await call("shop_find", {
        ref: v.ref.trim(),
        tel: v.phone,
      });
      if (!found)
        say(
          "No order matches that number and phone. Check them and try again.",
        );
      else {
        set(found);
        history.replaceState(null, "", orderPath(found));
      }
    } catch (err) {
      say(err.message);
    } finally {
      wait(false);
    }
  }
  async function run(job) {
    wait(true);
    say("");
    try {
      await job();
    } catch (err) {
      say(err.message);
    } finally {
      wait(false);
    }
  }
  const start = () =>
    run(async () => {
      const result = await pay(order, "start");
      if (result.checkout) location.assign(result.checkout);
      else if (result.paid) await open();
      else
        throw Error(
          result.error || "Online payment is off right now. Please contact us.",
        );
    });
  const cancel = () =>
    confirm("Cancel this order?") &&
    run(async () => {
      set(
        await call("shop_cancel", {
          ref: order.reference,
          receipt: order.token,
        }),
      );
      wakeMail();
    });

  if (loading) return <p role="status">Looking for your order…</p>;
  if (!order)
    return (
      <form className="shop-find" onSubmit={find}>
        <p>
          Type your order number and the phone number you gave us. You can also
          open the link we gave you when you ordered.
        </p>
        <label>
          Order number
          <input
            name="ref"
            required
            placeholder="CKS-1234ABCD"
            autoCapitalize="characters"
          />
        </label>
        <label>
          Phone number
          <input
            name="phone"
            type="tel"
            required
            autoComplete="tel"
            placeholder="0712 345 678"
          />
        </label>
        {msg && (
          <p className="field-error" role="alert">
            {msg}
          </p>
        )}
        <button className="btn" disabled={busy}>
          {busy ? "Looking…" : "Find my order"}
        </button>
      </form>
    );
  const ended = ["cancelled", "returned"].includes(order.status);
  const unpaid = order.method === "online" && order.payment === "unpaid";
  const at = steps.indexOf(order.status);
  return (
    <div className="shop-order">
      <div className="shop-order-top">
        <div>
          <small>Order {order.reference}</small>
          <h2>
            {ended
              ? statusName(order)
              : unpaid
                ? "Waiting for your payment"
                : order.status === "new"
                  ? "Thank you, " + order.name + ". We got your order."
                  : statusName(order)}
          </h2>
        </div>
        {order.mode === "test" && <b className="shop-test">Test order</b>}
      </div>
      {!ended && (
        <ol className="shop-steps">
          {steps.map((s, i) => (
            <li
              key={s}
              data-done={i <= at ? "" : undefined}
              aria-current={i === at ? "step" : undefined}
            >
              <i>{i <= at && <Check size={15} aria-hidden="true" />}</i>
              {statusName({ status: s, pickup: order.pickup })}
            </li>
          ))}
        </ol>
      )}
      {unpaid && !ended && (
        <div className="shop-payment">
          <p>
            We keep these items for you until <b>{when(order.held_until)}</b>.
          </p>
          <button className="btn orange" disabled={busy} onClick={start}>
            Pay {ksh(order.total)} <ArrowRight size={17} aria-hidden="true" />
          </button>
          <button
            className="text-button"
            disabled={busy}
            onClick={() => run(open)}
          >
            I have paid. Check again
          </button>
        </div>
      )}
      {msg && (
        <p className="field-error" role="alert">
          {msg}
        </p>
      )}
      <div className="shop-columns">
        <div>
          <ul className="shop-lines">
            {order.items.map((x) => (
              <li key={x.name}>
                {x.image ? (
                  <img
                    {...picture(x.image, "110px")}
                    alt=""
                    width="110"
                    height="110"
                  />
                ) : (
                  <span className="shop-blank" />
                )}
                <div>
                  {x.slug ? (
                    <Link href={"/shop/" + x.slug}>{x.name}</Link>
                  ) : (
                    <b>{x.name}</b>
                  )}
                  <small>
                    {x.qty} × {ksh(x.price)}
                  </small>
                </div>
                <strong>{ksh(x.price * x.qty)}</strong>
              </li>
            ))}
          </ul>
          <h3>What has happened</h3>
          <ol className="shop-log">
            {order.events.map((e, i) => (
              <li key={i}>
                <b>
                  {words[e.status] ||
                    statusName({ status: e.status, pickup: order.pickup })}
                </b>
                <small>{when(e.at)}</small>
                {e.note && <p>{e.note}</p>}
              </li>
            ))}
          </ol>
        </div>
        <aside className="shop-sum">
          <p className="shop-row">
            <span>Items</span> <b>{ksh(order.subtotal)}</b>
          </p>
          <p className="shop-row">
            <span>Delivery</span>
            <b>{order.delivery_fee ? ksh(order.delivery_fee) : "Free"}</b>
          </p>
          <p className="shop-row is-total">
            <span>Total</span> <b>{ksh(order.total)}</b>
          </p>
          <p className="shop-row">
            <span>Payment</span>
            <b>
              {order.method === "delivery" && order.payment === "unpaid"
                ? "When you get it"
                : payments[order.payment]}
            </b>
          </p>
          <p>
            <small>{order.pickup ? "Collect from" : "Going to"}</small>
            <br />
            {order.pickup ? shop.pickup || order.area : order.area}
            {order.address && (
              <>
                <br />
                {order.address}
              </>
            )}
          </p>
          <button
            type="button"
            className="btn is-quiet"
            onClick={async () => {
              const url = location.origin + orderPath(order);
              try {
                await navigator.clipboard.writeText(url);
                copy(true);
              } catch {
                prompt("Copy this private link", url);
              }
            }}
          >
            <Copy size={17} aria-hidden="true" />{" "}
            {copied ? "Link copied" : "Copy my order link"}
          </button>
          <button
            type="button"
            className="btn is-quiet"
            onClick={() => window.print()}
          >
            <Printer size={17} aria-hidden="true" /> Print
          </button>
          {shop.phone && (
            <a
              className="btn is-quiet"
              href={"tel:" + shop.phone.replace(/\s/g, "")}
            >
              <Phone size={17} aria-hidden="true" /> Call the shop
            </a>
          )}
          {order.can_cancel && (
            <button
              type="button"
              className="text-button"
              disabled={busy}
              onClick={cancel}
            >
              <X size={17} aria-hidden="true" /> Cancel this order
            </button>
          )}
          <p>
            <small>
              Keep your order link private. Anyone who has it can see this page.
            </small>
          </p>
        </aside>
      </div>
    </div>
  );
}
