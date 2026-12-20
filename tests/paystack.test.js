import test from "node:test";
import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import {
  feeMinor,
  signed,
  matchesPayment,
  paystack,
  listingRef,
} from "../lib/paystack.js";
test("KES fees require explicit positive amounts in whole minor units", () => {
  assert.equal(feeMinor("125.50"), 12550);
  for (const v of [undefined, "", "0", "1e5", "-5", "1.001"])
    assert.equal(feeMinor(v), 0);
});
test("webhook requires signature for original request bytes", () => {
  const body = Buffer.from('{"event":"charge.success"}');
  const signature = createHmac("sha512", "test").update(body).digest("hex");
  assert.ok(signed(body, signature, "test"));
  assert.ok(!signed(Buffer.from("{}"), signature, "test"));
  assert.ok(!signed(body, "", "test"));
});
test("only exact listing payments match", () => {
  const row = {
    amount_minor: 10000,
    reference: "CKL-12345678-1111-2222-3333-123456789abc",
    mode: "test",
  };
  const payment = {
    reference: row.reference,
    status: "success",
    amount: 10000,
    currency: "KES",
    domain: "test",
    paid_at: "2026-12-20T11:00:00Z",
  };
  assert.ok(listingRef(row.reference));
  assert.ok(!listingRef("CK-12345678"));
  assert.ok(matchesPayment(row, payment));
  for (const change of [
    { domain: "live" },
    { reference: "other" },
    { currency: "USD" },
    { status: "pending" },
    { amount: 5 },
    { paid_at: null },
  ])
    assert.ok(!matchesPayment(row, { ...payment, ...change }));
});
test("provider errors fail closed", async () => {
  await assert.rejects(
    paystack(
      "fake",
      "initialize",
      { amount: 1 },
      async () => new Response(null, { status: 403 }),
    ),
  );
});
