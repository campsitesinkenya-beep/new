// Quotes every value and stops spreadsheets running text as a formula.
const cell = (value) => {
  const text = value === null || value === undefined ? "" : String(value);
  const phone = /^\+[\d\s()-]+$/.test(text);
  const risky =
    typeof value === "string" && !phone && /^\s*[=+\-@\t\r]/.test(text);
  const safe = risky ? "'" + text : text;
  return '"' + safe.replaceAll('"', '""') + '"';
};
// The leading mark makes Excel read accents and Swahili names correctly.
export const toCsv = (columns, rows) =>
  "\ufeff" +
  [
    columns.map(([title]) => cell(title)),
    ...rows.map((r) => columns.map(([, get]) => cell(get(r)))),
  ]
    .map((line) => line.join(","))
    .join("\r\n") +
  "\r\n";
