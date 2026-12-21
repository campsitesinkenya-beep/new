import { config, settleShop } from "../../../paystack/server";
import { sendMail } from "../../mail/send";
import { shopRef } from "../../../../../lib/paystack";
import { orderPath } from "../../../../../lib/shop";
// Paystack sends people back here. The payment is checked with Paystack, and
// never taken from this address.
export async function GET(req) {
  const ctx = config();
  if (!ctx) return new Response("Payment status unavailable", { status: 503 });
  const ref = new URL(req.url).searchParams.get("reference");
  let path = "/shop/order";
  if (shopRef(ref)) {
    try {
      const { data } = await ctx.db
        .from("shop_orders")
        .select("reference,token")
        .eq("pay_ref", ref)
        .maybeSingle();
      if (data) {
        path = orderPath(data);
        if (await settleShop(ctx, ref)) await sendMail(ctx);
      }
    } catch {
      console.error("Shop payment check failed on return");
    }
  }
  return new Response(null, {
    status: 303,
    headers: {
      Location: ctx.site + path,
      "Cache-Control": "no-store",
      "Referrer-Policy": "no-referrer",
    },
  });
}
