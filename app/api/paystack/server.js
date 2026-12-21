import { endpoint } from "../../../lib/public-config";
import { createClient } from "@supabase/supabase-js";
import { origin } from "../../../lib/seo";
import {
  listingRef,
  matchesPayment,
  paystack,
  shopRef,
} from "../../../lib/paystack";
export function config() {
  const key = process.env.PAYSTACK_SECRET_KEY,
    mode = process.env.PAYSTACK_MODE,
    secret = process.env.SUPABASE_SECRET_KEY,
    site = origin();
  if (
    !secret ||
    !site ||
    !["test", "live"].includes(mode) ||
    !key?.startsWith("sk_" + mode + "_") ||
    (mode === "live" && site !== "https://www.campsitesinkenya.co.ke")
  )
    return null;
  return {
    key,
    mode,
    site,
    amount: 49900,
    db: createClient(endpoint, secret, {
      auth: { persistSession: false, autoRefreshToken: false },
    }),
  };
}
export async function settle(ctx, ref) {
  if (!ctx || !listingRef(ref)) return false;
  const { db, key, mode } = ctx;
  const { data: row, error } = await db
    .from("ck_listing_payments")
    .select("*")
    .eq("reference", ref)
    .eq("mode", mode)
    .maybeSingle();
  if (error) throw error;
  if (!row) return false;
  if (row.reversed_at || row.paid_at) return true;
  const payment = await paystack(key, "verify/" + ref);
  if (!matchesPayment(row, payment)) return false;
  const result = await db.rpc("ck_settle_listing", {
    ref,
    environment: mode,
    minor: payment.amount,
    paid: payment.paid_at,
  });
  if (result.error) throw result.error;
  return result.data === true;
}

// Shop orders: the payment is always checked with Paystack itself.
export async function settleShop(ctx, ref) {
  if (!ctx || !shopRef(ref)) return false;
  const { db, key, mode } = ctx;
  const { data: row, error } = await db
    .from("shop_orders")
    .select("payment,total,pay_ref,mode")
    .eq("pay_ref", ref)
    .eq("mode", mode)
    .maybeSingle();
  if (error) throw error;
  if (!row) return false;
  if (row.payment !== "unpaid") return true;
  const payment = await paystack(key, "verify/" + ref);
  if (
    !matchesPayment(
      { reference: ref, mode, amount_minor: row.total * 100 },
      payment,
    )
  )
    return false;
  const result = await db.rpc("shop_settle", {
    ref,
    environment: mode,
    minor: payment.amount,
    paid: payment.paid_at,
  });
  if (result.error) throw result.error;
  return result.data === true;
}
