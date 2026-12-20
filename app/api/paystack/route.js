import { randomUUID } from "node:crypto";
import { config, settle } from "./server";
import { paystack } from "../../../lib/paystack";
function reply(data, status = 200) {
  return Response.json(data, {
    status,
    headers: { "Cache-Control": "private, no-store" },
  });
}
export async function POST(req) {
  try {
    const auth = req.headers.get("authorization") || "";
    if (!/^Bearer [^\s]+$/.test(auth))
      return reply({ error: "Sign in first." }, 401);
    const ctx = config();
    if (!ctx) return reply({ disabled: true });
    const { db, key, site, mode, amount } = ctx;
    const {
      data: { user },
    } = await db.auth.getUser(auth.slice(7));
    if (!user?.email)
      return reply({ error: "Sign in with an email address." }, 401);
    const { camp, action, source } = await req.json();
    if (
      !["status", "start", "check"].includes(action) ||
      typeof camp !== "string"
    )
      return reply({ error: "Invalid request." }, 400);
    const [owner, profile] = await Promise.all([
      db
        .from("campsites")
        .select("status")
        .eq("id", camp)
        .eq("owner_id", user.id)
        .single(),
      db.from("profiles").select("suspended").eq("id", user.id).single(),
    ]);
    if (!owner.data || profile.data?.suspended !== false)
      return reply({ error: "Listing owner required." }, 403);
    const { data: row, error } = await db
      .from("ck_listing_payments")
      .select("*")
      .eq("campsite_id", camp)
      .eq("mode", mode)
      .maybeSingle();
    if (error) throw error;
    const info = { mode, amount: row?.amount_minor || amount };
    if (row?.paid_at) return reply({ ...info, paid: true });
    if (row && row.payer !== user.id)
      return reply(
        { error: "Contact Camp Kenya about this listing fee." },
        409,
      );
    if (row && action === "check" && (await settle(ctx, row.reference)))
      return reply({ ...info, paid: true });
    if (!amount || !["pending", "published"].includes(owner.data.status))
      return reply({ disabled: true });
    if (action !== "start") return reply({ ...info, pending: !!row });
    if (row) return reply({ checkout: row.checkout });
    const reference = "CKL-" + randomUUID();
    const data = await paystack(key, "initialize", {
      reference,
      amount,
      currency: "KES",
      email: user.email,
      callback_url: site + "/api/paystack/callback",
      metadata: { purpose: "listing_fee", campsite_id: camp },
    });
    const checkout = new URL(data.authorization_url);
    if (
      data.reference !== reference ||
      checkout.origin !== "https://checkout.paystack.com"
    )
      throw Error("Unexpected checkout");
    const inserted = await db
      .from("ck_listing_payments")
      .insert({
        reference,
        campsite_id: camp,
        payer: user.id,
        mode,
        amount_minor: amount,
        checkout: checkout.href,
        source:
          typeof source === "string" &&
          /^[a-z0-9][a-z0-9._:-]{0,119}$/.test(source)
            ? source
            : null,
      });
    if (inserted.error) throw inserted.error;
    return reply({ checkout: checkout.href });
  } catch {
    return reply(
      {
        error:
          "Could not complete the payment check. Refresh your listing before retrying.",
      },
      503,
    );
  }
}
