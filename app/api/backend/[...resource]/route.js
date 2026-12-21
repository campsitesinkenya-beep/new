import {
  endpoint,
  marker,
  serverKey,
  backendPath,
} from "../../../../lib/public-config";
import { changed } from "../../../../lib/server-cache";
import { createHash } from "node:crypto";
const limits = new Map();
function allow(key, limit) {
  const now = Date.now();
  if (limits.size > 5000)
    for (const [k, v] of limits) if (v.end < now) limits.delete(k);
  const old = limits.get(key);
  if (!old || old.end < now) {
    if (limits.size > 10000) return false;
    limits.set(key, { n: 1, end: now + 600000 });
    return true;
  }
  return ++old.n <= limit;
}
const reject = (status, message) =>
  Response.json(
    { message },
    { status, headers: { "cache-control": "no-store" } },
  );
async function backend(req) {
  try {
    const url = new URL(req.url),
      path = url.pathname.slice("/api/backend".length);
    if (!backendPath(path)) return reject(404, "Unavailable");
    if (
      req.headers.get("sec-fetch-site") === "cross-site" ||
      (req.headers.get("origin") &&
        new URL(req.headers.get("origin")).host !== req.headers.get("host"))
    )
      return reject(403, "Origin not allowed");
    const headers = new Headers({ apikey: serverKey(process.env) });
    for (const name of [
      "accept",
      "content-type",
      "prefer",
      "range",
      "range-unit",
      "x-upsert",
      "x-supabase-api-version",
    ])
      if (req.headers.has(name)) headers.set(name, req.headers.get(name));
    const auth = req.headers.get("authorization");
    if (auth && auth !== "Bearer " + marker) headers.set("authorization", auth);
    const upload =
      path.startsWith("/storage/v1/object/") &&
      !path.includes("/list/") &&
      !path.includes("/sign/") &&
      req.method === "POST";
    const max = upload ? 5400000 : 1500000;
    if (Number(req.headers.get("content-length")) > max)
      return reject(413, "File too large");
    let body;
    if (req.body) {
      const chunks = [],
        reader = req.body.getReader();
      let size = 0;
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        size += value.length;
        if (size > max) {
          await reader.cancel();
          return reject(413, "Request too large");
        }
        chunks.push(value);
      }
      body = Buffer.concat(chunks);
    }
    if (upload) {
      const form = await new Response(body, {
        headers: { "content-type": headers.get("content-type") || "" },
      }).formData();
      const file = [...form.values()].find((v) => typeof v !== "string");
      const photo = path.includes("/photos/");
      if (!file || file.size > (photo ? 3145728 : 5242880))
        return reject(413, "Invalid upload size");
      const bytes = Buffer.from(await file.slice(0, 12).arrayBuffer()).toString(
        "latin1",
      );
      if (
        !(
          file.type === "image/webp" &&
          bytes.startsWith("RIFF") &&
          bytes.endsWith("WEBP")
        ) &&
        !(
          file.type === "application/pdf" &&
          !photo &&
          bytes.startsWith("%PDF-")
        )
      )
        return reject(415, "Unsupported file format");
    }
    if (["/auth/v1/signup", "/auth/v1/recover"].includes(path)) {
      const email = JSON.parse(body?.toString() || "{}").email;
      if (typeof email !== "string" || !email.trim())
        return reject(400, "Enter your email");
      const id = createHash("sha256")
        .update(email.trim().toLowerCase())
        .digest("hex");
      if (!allow(path + id, 3) || !allow(path, 80))
        return reject(429, "Please wait before trying again.");
    }
    const response = await fetch(endpoint + path + url.search, {
      headers,
      method: req.method,
      body,
      cache: "no-store",
      redirect: "error",
      signal: AbortSignal.timeout(20000),
    });
    changed(req.method, path, headers.has("authorization"), response.ok);
    const out = new Headers({
      "cache-control": "no-store",
      "x-robots-tag": "noindex",
    });
    for (const key of [
      "content-type",
      "content-range",
      "retry-after",
      "x-supabase-api-version",
    ])
      if (response.headers.has(key)) out.set(key, response.headers.get(key));
    if (response.status >= 500) {
      console.error(
        "Backend request failed",
        response.status,
        path.split("/")[1],
      );
      return reject(503, "Service temporarily unavailable");
    }
    if (response.status >= 400 && path.startsWith("/rest/")) {
      const err = await response.json().catch(() => ({}));
      return Response.json(
        {
          code: err.code,
          message:
            err.code === "P0001" &&
            !/sql|stack|schema|column|relation/i.test(err.message || "")
              ? err.message
              : "Request could not be completed. Check your details or permissions.",
        },
        { status: response.status, headers: out },
      );
    }
    return new Response(response.body, {
      status: response.status,
      headers: out,
    });
  } catch (e) {
    console.error("Backend unavailable", e.name);
    return reject(503, "Service temporarily unavailable");
  }
}
export {
  backend as GET,
  backend as HEAD,
  backend as POST,
  backend as PATCH,
  backend as PUT,
  backend as DELETE,
};
