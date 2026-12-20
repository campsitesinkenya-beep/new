import { createClient } from "@supabase/supabase-js";
import { origin } from "../../../lib/seo";
import {
  callGoogle,
  googleRequest,
  permitted,
} from "../../../lib/search-console";
function reply(data, status = 200) {
  return Response.json(data, {
    status,
    headers: {
      "Cache-Control": "private, no-store",
      "X-Robots-Tag": "noindex",
    },
  });
}
export async function POST(req) {
  const authorization = req.headers.get("authorization") || "";
  if (!/^Bearer [^\s]+$/.test(authorization))
    return reply({ error: "Sign in as an administrator." }, 401);
  try {
    const db = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL,
      process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
      {
        global: { headers: { Authorization: authorization } },
        auth: { persistSession: false, autoRefreshToken: false },
      },
    );
    const {
      data: { user },
    } = await db.auth.getUser(authorization.slice(7));
    if (!user) return reply({ error: "Please sign in again." }, 401);
    const [{ data: account }, { data: profile }] = await Promise.all([
      db.from("user_roles").select("role").eq("user_id", user.id).single(),
      db.from("profiles").select("suspended").eq("id", user.id).single(),
    ]);
    if (!permitted(account?.role, profile?.suspended))
      return reply({ error: "Active administrator access required." }, 403);
    const site = origin(),
      credentials = process.env.GSC_SERVICE_ACCOUNT_JSON;
    if (site !== "https://www.campsitesinkenya.co.ke" || !credentials)
      return reply(
        {
          error:
            "Configure SITE_URL and GSC_SERVICE_ACCOUNT_JSON in HCode first.",
        },
        503,
      );
    let request;
    try {
      const { action, path } = await req.json();
      request = googleRequest(
        action,
        path,
        site,
        process.env.GSC_PROPERTY || undefined,
      );
    } catch (e) {
      return reply(
        {
          error:
            e.message === "property"
              ? "Check GSC_PROPERTY in HCode."
              : "Enter a public Camp Kenya page URL without filters.",
        },
        400,
      );
    }
    const result = await callGoogle(request, credentials);
    return reply(result, result.error ? 502 : 200);
  } catch {
    return reply(
      {
        error: "Connection failed. Check the server credentials and try again.",
      },
      502,
    );
  }
}
