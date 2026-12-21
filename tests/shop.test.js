import test from "node:test";
import assert from "node:assert/strict";
import {
  canBuy,
  deliveryFee,
  kenyanPhone,
  missing,
  orderPath,
  parseBasket,
  parseOrder,
  price,
  setQty,
  settings,
  stockNote,
} from "../lib/shop.js";
import { shopRef } from "../lib/paystack.js";
import { cacheable } from "../lib/server-cache.js";

const a = "11111111-1111-4111-8111-111111111111",
  b = "22222222-2222-4222-8222-222222222222";
test("a damaged basket never breaks the shop", () => {
  for (const raw of [null, "{", "5", '[{"id":"x","qty":1}]'])
    assert.deepEqual(parseBasket(raw), []);
  assert.deepEqual(
    parseBasket(
      JSON.stringify([
        { id: a, qty: 15 },
        { id: a, qty: 15 },
        { id: b, qty: -1 },
      ]),
    ),
    [{ id: a, qty: 20 }],
  );
});
test("items can be added, changed and removed", () => {
  let list = setQty([], a, 2);
  list = setQty(list, a, 99);
  assert.deepEqual(list, [{ id: a, qty: 20 }]);
  assert.deepEqual(setQty(list, a, 0), []);
});
test("the basket uses today's price and stock", () => {
  const products = [
    { id: a, price: 1500, stock: 2 },
    { id: b, price: null, stock: 9 },
  ];
  assert.equal(price([{ id: a, qty: 2 }], products).subtotal, 3000);
  assert.ok(price([{ id: a, qty: 2 }], products).ok);
  assert.equal(
    price([{ id: a, qty: 3 }], products).lines[0].problem,
    "Only 2 left.",
  );
  assert.ok(!price([{ id: b, qty: 1 }], products).ok);
  assert.ok(!price([], products).ok);
});
test("delivery is free for pick-up and over the limit", () => {
  const shop = settings({ free_over: 5000 });
  assert.equal(deliveryFee({ id: a, fee: 300 }, 4999, shop), 300);
  assert.equal(deliveryFee({ id: a, fee: 300 }, 5000, shop), 0);
  assert.equal(deliveryFee({ id: "pickup" }, 10, shop), 0);
});
test("the shop cannot open until everything is ready", () => {
  const empty = missing({
    products: [],
    areas: [],
    shop: settings(),
    online: false,
  });
  assert.equal(empty.length, 5);
  assert.deepEqual(
    missing({
      products: [{ price: 5, stock: 1, status: "published" }],
      areas: [{ active: true }],
      shop: settings({ returns_days: 7, phone: "0712", pay_on_delivery: true }),
      online: false,
    }),
    [],
  );
  assert.equal(settings({ open: "yes" }).open, false);
});
test("order links and phone numbers are checked", () => {
  const order = { reference: "CKS-12AB34CD", token: a };
  assert.deepEqual(parseOrder(orderPath(order).split("#")[1]), {
    ref: "CKS-12AB34CD",
    token: a,
  });
  assert.equal(parseOrder("#CKS-12AB34CD/1"), null);
  assert.ok(kenyanPhone("+254 712 345 678") && kenyanPhone("0112345678"));
  assert.ok(!kenyanPhone("12345"));
  assert.ok(shopRef("CKS-" + a) && !shopRef("CKS-12AB34CD"));
});
test("stock words", () => {
  assert.equal(stockNote({ price: null }), "Ask for the price");
  assert.equal(stockNote({ price: 5, stock: 0 }), "Sold out");
  assert.ok(!canBuy({ price: 5, stock: 1, status: "draft" }));
});
test("orders are never kept in the server's memory", () => {
  for (const name of ["place_order", "track", "find", "cancel", "settle"])
    assert.ok(
      !cacheable("https://x.supabase.co/rest/v1/rpc/shop_" + name, {
        method: "POST",
      }),
    );
});
