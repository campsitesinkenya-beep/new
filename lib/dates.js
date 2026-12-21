const day = 86400000;
export const shift = (date, days) =>
  new Date(Date.parse(date) + days * day).toISOString().slice(0, 10);
export function shiftMonth(month, by) {
  const d = new Date(month + "-01T00:00:00Z");
  d.setUTCMonth(d.getUTCMonth() + by);
  return d.toISOString().slice(0, 7);
}
export const nightsBetween = (start, end) =>
  start && end ? Math.round((Date.parse(end) - Date.parse(start)) / day) : 0;
// Monday is column 1.
export const column = (date) => ((new Date(date).getUTCDay() + 6) % 7) + 1;
export const say = (date, options) =>
  new Date(date).toLocaleDateString("en-GB", { ...options, timeZone: "UTC" });
// The next range after a tap on a date.
export function choose({ start, end }, date) {
  return !start || end || date <= start
    ? { start: date, end: "" }
    : { start, end: date };
}
