import { randomUUID } from "node:crypto";
import { config, settleShop } from "../../paystack/server";
import { sendMail } from "../mail/send";
import { paystack } from "../../../../lib/paystack";
import { parseOrder } from "../../../../lib/shop";
const reply = (data, status = 200) =>
  Response.json(data, {
    status,
    headers: { "Cache-Control": "private, no-store" },
  });
// The private order link is the only thing needed to pay for an order.
export async function POST(req) {
  try {
    const ctx = config();
    if (!ctx) return reply({ disabled: true });
    const { order, action } = await req.json();
    const link = parseOrder(order);
    if (!link || !["start", "check"].includes(action))
      return reply({ error: "Open your order link again." }, 400);
    const { db, key, site, mode } = ctx;
    const { data: row, error } = await db
      .from("shop_orders")
      .select("*")
      .eq("reference", link.ref)
      .eq("token", link.token)
      .maybeSingle();
    if (error) throw error;
    if (!row) return reply({ error: "We could not find that order." }, 404);
    if (row.payment !== "unpaid") return reply({ paid: true });
    if (row.pay_ref && row.mode === mode) {
      if (await settleShop(ctx, row.pay_ref)) {
        await sendMail(ctx);
        return reply({ paid: true });
      }
    }
    if (action === "check") return reply({ paid: false });
    if (row.method !== "online" || row.status !== "new")
      return reply({ error: "This order can no longer be paid for." }, 409);
    if (row.checkout && row.mode === mode)
      return reply({ checkout: row.checkout });
    const pay_ref = "CKS-" + randomUUID();
    const data = await paystack(key, "initialize", {
      reference: pay_ref,
      amount: row.total * 100,
      currency: "KES",
      email: row.email,
      callback_url: site + "/api/shop/pay/return",
      metadata: { purpose: "shop_order", order: row.reference },
    });
    const checkout = new URL(data.authorization_url);
    if (
      data.reference !== pay_ref ||
      checkout.origin !== "https://checkout.paystack.com"
    )
      throw Error("Unexpected checkout");
    // Two clicks at once must not leave two payments open.
    let query = db
      .from("shop_orders")
      .update({ pay_ref, checkout: checkout.href, mode })
      .eq("id", row.id)
      .eq("payment", "unpaid")
      .eq("status", "new");
    query = row.pay_ref
      ? query.eq("pay_ref", row.pay_ref)
      : query.is("pay_ref", null);
    const saved = await query.select("checkout");
    if (saved.error) throw saved.error;
    if (!saved.data.length)
      return reply({ error: "Refresh this page and try again." }, 409);
    return reply({ checkout: checkout.href });
  } catch {
    console.error("Shop payment could not start");
    return reply(
      { error: "We could not reach Paystack. Please try again soon." },
      503,
    );
  }
}
