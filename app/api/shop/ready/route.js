import { config } from "../../paystack/server";
export const dynamic = "force-dynamic";
// Tells the admin screen which services are set up. No secrets are shown.
export function GET() {
  const ctx = config();
  return Response.json(
    {
      online: Boolean(ctx),
      test: ctx?.mode === "test",
      email: Boolean(
        process.env.RESEND_API_KEY && process.env.SUPABASE_SECRET_KEY,
      ),
    },
    { headers: { "Cache-Control": "no-store" } },
  );
}
