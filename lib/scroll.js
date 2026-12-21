// Which way the page is moving: "down" hides the bars, "up" brings them back.
// Small shakes are ignored, and so is the bounce at either end of the page.
export function direction(now, last, before, end) {
  const y = Math.max(0, Math.min(now, end));
  if (y < 80) return ["up", y];
  if (Math.abs(y - last) < 10) return [before, last];
  return [y > last ? "down" : "up", y];
}
