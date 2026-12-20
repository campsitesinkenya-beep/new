import { signed, listingRef } from "../../../../lib/paystack";
import { config, settle } from "../server";
export async function POST(req) {
  try {
    const ctx = config();
    if (!ctx) return new Response(null, { status: 503 });
    const raw = Buffer.from(await req.arrayBuffer());
    if (!signed(raw, req.headers.get("x-paystack-signature"), ctx.key))
      return new Response(null, { status: 401 });
    const event = JSON.parse(raw.toString());
    if (
      event.event === "charge.success" &&
      listingRef(event.data?.reference) &&
      !(await settle(ctx, event.data.reference))
    )
      return new Response(null, { status: 503 });
    return new Response("OK");
  } catch {
    return new Response(null, { status: 503 });
  }
}
