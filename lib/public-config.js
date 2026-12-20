// Browser-visible project settings only. Server credentials must stay in HCode.
const project = "https://bqzcgqqerhovffyjyarc.supabase.co";
const publishable = "sb_publishable_LoIY5U55qi0rmgg3OjZkiQ_QbDZDN3l";
export function publicConfig(url, key) {
  const endpoint = url?.trim().replace(/\/+$/, "") || project;
  const publicKey = key?.trim() || (endpoint === project ? publishable : "");
  if (!publicKey)
    throw Error(
      "Set NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY for this Supabase project.",
    );
  return { endpoint, publicKey };
}
export const { endpoint, publicKey } = publicConfig(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
);
