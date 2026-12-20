export function videoId(value) {
  try {
    const u = new URL(value);
    if (u.protocol !== "https:" || u.username || u.password || u.port)
      return null;
    const host = u.hostname.replace(/^(www|m)\./, "");
    const id =
      host === "youtu.be"
        ? u.pathname.slice(1)
        : ["youtube.com", "youtube-nocookie.com"].includes(host)
          ? u.pathname === "/watch"
            ? u.searchParams.get("v")
            : u.pathname.match(/^\/(?:embed|shorts|live)\/([\w-]+)$/)?.[1]
          : null;
    return /^[\w-]{11}$/.test(id || "") ? id : null;
  } catch {
    return null;
  }
}
export function stayRange(start, end, days) {
  const count = (Date.parse(end) - Date.parse(start)) / 86400000;
  if (!Number.isInteger(count) || count < 1 || count > 60) return 0;
  for (let i = 0; i < count; i++) {
    const day = new Date(Date.parse(start) + 86400000 * i)
      .toISOString()
      .slice(0, 10);
    if (!days[day] || days[day] === "blocked") return 0;
  }
  return count;
}
export function estimate(prices, unit, guests, nights) {
  const rates = prices.filter(
    (p) =>
      (p.accommodation_type_id || "") === unit &&
      ["camping", "accommodation"].includes(p.kind) &&
      p.audience === "any" &&
      p.guest === "any" &&
      ["person", "night", "tent", "group"].includes(p.unit) &&
      p.amount > 0,
  );
  if (!nights || rates.length !== 1) return null;
  const p = rates[0];
  return (
    p.currency +
    " " +
    (p.amount * nights * (p.unit === "person" ? guests : 1)).toLocaleString(
      "en-KE",
    )
  );
}
