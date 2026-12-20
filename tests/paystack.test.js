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
test("verified processed refunds use the stable Paystack refund ID", async () => {
  const { refundDetails } = await import("../lib/paystack.js");
  const ref = "CKL-12345678-1111-2222-3333-123456789abc";
  const data = {
    domain: "live",
    currency: "KES",
    transaction_reference: ref,
    amount: "200",
  };
  const send = async (url) =>
    Response.json({
      status: true,
      data: url.includes("verify/")
        ? { reference: ref, id: 42, domain: "live", currency: "KES" }
        : [
            {
              transaction: 42,
              domain: "live",
              id: 88,
              status: "processed",
              currency: "KES",
              amount: 200,
            },
            {
              transaction: 42,
              domain: "live",
              id: 89,
              status: "failed",
              currency: "KES",
              amount: 200,
            },
          ],
    });
  assert.deepEqual(await refundDetails(data, "fake", "live", send), [
    { ref, refund_id: "88", minor: 200 },
  ]);
  assert.deepEqual(await refundDetails(data, "fake", "test", send), []);
});
test("only the signature-checked webhook initiates settlement", async () => {
  const { readFileSync } = await import("node:fs");
  for (const p of ["callback/route.js", "route.js"])
    assert.doesNotMatch(
      readFileSync("app/api/paystack/" + p, "utf8"),
      /settle\(|ck_settle_listing/,
    );
});
