import { NextResponse } from "next/server";
import { db } from "./lib/data";
let expiry = 0,
  redirects = new Map();
export async function proxy(request) {
  const url = request.nextUrl.clone();
  if (
    !["GET", "HEAD"].includes(request.method) ||
    !/^\/[a-z0-9_-]+(\/[a-z0-9_-]+)?$/.test(url.pathname)
  )
    return NextResponse.next();
  if (Date.now() > expiry) {
    const { data, error } = await db
      .from("ck_redirects")
      .select("old_path,new_path")
      .abortSignal(AbortSignal.timeout(3000));
    if (!error) {
      redirects = new Map(data.map((m) => [m.old_path, m.new_path]));
      expiry = Date.now() + 60000;
    }
  }
  const target = redirects.get(url.pathname);
  if (!target || redirects.has(target)) return NextResponse.next();
  url.pathname = target;
  return NextResponse.redirect(url, 308);
}
export const config = {
  matcher: ["/((?!api/|_next/|brands/|SVG/|.*\\..*).*)"],
};
