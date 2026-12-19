export function nights(first, last) {
  const from = Date.parse(first),
    to = Date.parse(last);
  if (!Number.isFinite(from + to) || to < from || to - from > 365 * 86400000)
    throw Error("Choose 1 to 366 consecutive nights.");
  return Array.from({ length: 1 + (to - from) / 86400000 }, (_, i) =>
    new Date(from + i * 86400000).toISOString().slice(0, 10),
  );
}
export function monthDates(month) {
  const last = new Date(Date.parse(month + "-01"));
  last.setUTCMonth(last.getUTCMonth() + 1, 0);
  return nights(month + "-01", last.toISOString().slice(0, 10));
}
