import { config, settle } from "../server";
export async function GET(req) {
  const ctx = config();
  if (!ctx)
    return new Response("Payment verification unavailable", { status: 503 });
  const url = new URL("/account?listings=1", ctx.site);
  try {
    const ref = new URL(req.url).searchParams.get("reference");
    if (await settle(ctx, ref)) {
      const { data } = await ctx.db
        .from("ck_listing_payments")
        .select("campsite_id")
        .eq("reference", ref)
        .single();
      if (data) url.searchParams.set("listing", data.campsite_id);
    }
  } catch {
    /* Webhook and host refresh retry verification. */
  }
  return Response.redirect(url, 303);
}
