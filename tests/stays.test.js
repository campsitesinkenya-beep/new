import test from "node:test";
import assert from "node:assert/strict";
import { whatsappNumber, receiptPath, parseReceipt } from "../lib/stays.js";
test("click-to-chat prefers the camp WhatsApp contact and normalises Kenyan mobile numbers", () => {
  for (const n of [
    "0712 345 678",
    "+254 712-345-678",
    "712345678",
    "00254712345678",
  ])
    assert.equal(whatsappNumber(null, n), "254712345678");
  assert.equal(whatsappNumber("0112 345 678", "0712345678"), "254112345678");
  assert.equal(whatsappNumber("", "020 1234567"), null);
  assert.equal(whatsappNumber(null, "0712345678?text=x"), null);
  assert.equal(whatsappNumber(null, null), null);
});
test("private tracking uses a fragment and requires the entire receipt", () => {
  const ref = "CK-0011ABCD",
    token = "4e5250ab-1b70-4923-855d-df66a70aa9ab";
  const u = new URL(
    receiptPath({ reference: ref, receipt: token }),
    "https://example.org",
  );
  assert.equal(u.pathname, "/track");
  assert.equal(u.search, "");
  assert.deepEqual(parseReceipt(u.hash), { ref, token });
  assert.equal(parseReceipt(ref), null);
  assert.equal(parseReceipt(u.hash + "/bad"), null);
});
