// The next Friday to Sunday break, counted in Nairobi dates.
export function weekend(today, skip = 0) {
  const day = new Date(today + "T00:00:00Z");
  const from = day.getUTCDay();
  // On Saturday the current weekend still has a night left.
  const wait = from === 6 ? 0 : (5 - from + 7) % 7;
  const start = new Date(day.getTime() + (wait + skip * 7) * 86400000);
  if (from === 6 && skip) start.setUTCDate(start.getUTCDate() - 1);
  const friday = start.getUTCDay() === 5;
  const end = new Date(start.getTime() + (friday ? 2 : 1) * 86400000);
  const iso = (d) => d.toISOString().slice(0, 10);
  return { checkin: iso(start), checkout: iso(end) };
}
