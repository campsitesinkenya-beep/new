import { signed, listingRef, refundDetails } from "../../../../lib/paystack";
import { config, settle } from "../server";
export async function POST(req) {
  try {
    const ctx = config();
    if (!ctx) return new Response(null, { status: 503 });
    if (Number(req.headers.get("content-length")) > 262144)
      return new Response(null, { status: 413 });
    const raw = Buffer.from(await req.arrayBuffer());
    if (!signed(raw, req.headers.get("x-paystack-signature"), ctx.key))
      return new Response(null, { status: 401 });
    const { event, data } = JSON.parse(raw.toString());
    if (event === "charge.success" && listingRef(data?.reference)) {
      if (!(await settle(ctx, data.reference))) throw Error("Settlement");
    }
    if (event === "refund.processed") {
      const refunds = await refundDetails(data, ctx.key, ctx.mode);
      if (!refunds.length) throw Error("Refund format");
      for (const details of refunds) {
        const result = await ctx.db.rpc("ck_refund_listing", {
          ...details,
          environment: ctx.mode,
        });
        if (result.error || !result.data) throw Error("Refund");
      }
    }
    return new Response("OK");
  } catch {
    console.error("Paystack event requires reconciliation");
    return new Response(null, { status: 503 });
  }
}
