import { createHmac, timingSafeEqual } from "node:crypto";
export const listingRef = (ref) =>
  typeof ref === "string" && /^CKL-[0-9a-f-]{36}$/.test(ref);
export function feeMinor(value) {
  if (!/^\d{1,10}(\.\d{1,2})?$/.test(value || "")) return 0;
  const [whole, frac = ""] = value.split(".");
  return Number(whole) * 100 + Number(frac.padEnd(2, "0"));
}
export function signed(raw, signature, key) {
  return (
    !!key &&
    /^[a-f0-9]{128}$/.test(signature || "") &&
    timingSafeEqual(
      createHmac("sha512", key).update(raw).digest(),
      Buffer.from(signature, "hex"),
    )
  );
}
export function matchesPayment(row, data) {
  return (
    !!data &&
    data.reference === row.reference &&
    data.status === "success" &&
    data.domain === row.mode &&
    data.currency === "KES" &&
    data.amount === row.amount_minor &&
    typeof data.paid_at === "string" &&
    Number.isFinite(Date.parse(data.paid_at))
  );
}
export async function paystack(key, path, body, send = fetch) {
  const response = await send("https://api.paystack.co/transaction/" + path, {
    method: body ? "POST" : "GET",
    headers: {
      Authorization: "Bearer " + key,
      "Content-Type": "application/json",
    },
    body: body ? JSON.stringify(body) : undefined,
    cache: "no-store",
    redirect: "error",
    signal: AbortSignal.timeout(12000),
  });
  if (!response.ok) throw Error("Payment provider unavailable");
  const result = await response.json();
  if (!result.status || !result.data) throw Error("Provider error");
  return result.data;
}
