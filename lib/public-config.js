export const endpoint = (
  process.env.NEXT_PUBLIC_SUPABASE_URL ||
  "https://bqzcgqqerhovffyjyarc.supabase.co"
)
  .trim()
  .replace(/\/+$/, "");
export const marker = "camp-kenya-browser";
export function serverKey(env) {
  const key =
    env.SUPABASE_PUBLISHABLE_KEY ||
    env[["NEXT", "PUBLIC", "SUPABASE", "PUBLISHABLE", "KEY"].join("_")];
  if (!/^sb_publishable_[a-zA-Z0-9_-]+$/.test(key || ""))
    throw Error("Missing Supabase publishable key");
  return key;
}
export function backendPath(path) {
  return (
    /^\/(?:rest\/v1\/(?:rpc\/)?[a-z0-9_]+|auth\/v1\/(?:signup|token|settings|recover|user|logout|verify|resend)|storage\/v1\/object\/(?:(?:sign|list)\/)?(?:photos|documents)(?:\/[\w.-]+){0,3})$/.test(
      path,
    ) && !path.includes("..")
  );
}
