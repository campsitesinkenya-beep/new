export function channel(value) {
  try {
    const u = new URL(value);
    if (
      u.protocol !== "https:" ||
      u.username ||
      u.password ||
      u.port ||
      (!u.pathname.slice(1) && !u.hostname.endsWith(".substack.com"))
    )
      return null;
    const host = u.hostname.replace(/^(www|m)\./, "");
    if (host === "facebook.com" && /^\/groups\/[\w.-]+/.test(u.pathname))
      return "Facebook";
    if (host === "t.me" && /^\/(?:\+?[\w-]+)\/?$/.test(u.pathname))
      return "Telegram";
    if (host === "chat.whatsapp.com" && /^\/[\w-]+\/?$/.test(u.pathname))
      return "WhatsApp";
    if (
      host === "discord.gg" ||
      (host === "discord.com" && /^\/invite\/[\w-]+/.test(u.pathname))
    )
      return "Discord";
    if (
      (host === "substack.com" && u.pathname.startsWith("/@")) ||
      /^[a-z0-9-]+\.substack\.com$/.test(host)
    )
      return "Substack";
  } catch {}
  return null;
}
export function mailLink(value) {
  return /^[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}$/i.test(value || "")
    ? "mailto:" + value.replaceAll("%", "%25")
    : null;
}
export function safeSearch(value) {
  const q = value?.trim();
  return q && q.length <= 65 && !/[\d@:/]/.test(q) ? q.toLowerCase() : null;
}
