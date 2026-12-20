import { config } from "../server";
// A browser redirect is never evidence of a payment.
export async function GET() {
  const ctx = config();
  if (!ctx) return new Response("Payment status unavailable", { status: 503 });
  return Response.redirect(new URL("/account?listings=1", ctx.site), 303);
}
