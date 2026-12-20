import { db } from "../../../lib/data";
export const dynamic = "force-dynamic";
export async function GET() {
  try {
    const { error } = await db
      .from("counties")
      .select("id")
      .limit(1)
      .abortSignal(AbortSignal.timeout(5000));
    if (error) throw Error();
    return Response.json(
      { ok: true },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch {
    console.error("Health check failed");
    return Response.json({ ok: false }, { status: 503 });
  }
}
