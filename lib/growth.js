export function firstSource(url, referrer) {
  const here = new URL(url);
  for (const tag of ["utm_source", "ref"]) {
    const value = here.searchParams.get(tag);
    if (value && /^[a-z0-9][a-z0-9._-]{0,68}$/i.test(value))
      return (tag === "ref" ? "ref:" : "utm:") + value.toLowerCase();
  }
  if (referrer) {
    const host = new URL(referrer).hostname.toLowerCase();
    if (
      host !== here.hostname &&
      host.length <= 120 &&
      /^[a-z0-9.-]+$/.test(host)
    )
      return host;
  }
  return "direct";
}
export function attribution() {
  try {
    if (
      navigator.doNotTrack === "1" ||
      navigator.globalPrivacyControl ||
      localStorage.getItem("camp-privacy") === "off"
    )
      return null;
    const src =
      sessionStorage.getItem("ck-source") ||
      firstSource(location.href, document.referrer);
    sessionStorage.setItem("ck-source", src);
    return src;
  } catch {
    return null;
  }
}
export const kes = (value) =>
  "KES " +
  Number(value).toLocaleString("en-KE", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
