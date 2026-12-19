export function whatsappNumber(whatsapp, phone) {
  for (const [raw, explicit] of [
    [whatsapp, true],
    [phone, false],
  ]) {
    const input = String(raw ?? "")
      .trim()
      .replace(/[\s().-]/g, "");
    if (!/^\+?\d+$/.test(input)) continue;
    const digits = input.replace(/^(?:\+|00)/, "");
    if (/^0?[17]\d{8}$/.test(digits)) return "254" + digits.slice(-9);
    if (/^254[17]\d{8}$/.test(digits)) return digits;
    if (explicit && /^(?:\+|00)/.test(input) && /^[1-9]\d{7,14}$/.test(digits))
      return digits;
  }
  return null;
}
export function receiptPath({ reference, receipt }) {
  return (
    "/track#" +
    encodeURIComponent(reference) +
    "/" +
    encodeURIComponent(receipt)
  );
}
export function parseReceipt(value) {
  const [ref, token, ...extra] = value.replace(/^#/, "").split("/");
  return !extra.length &&
    /^CK-[A-F0-9]{8}$/i.test(ref) &&
    /^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i.test(token)
    ? { ref, token }
    : null;
}
export const statuses = {
  requested: "Awaiting confirmation",
  accepted: "Confirmed",
  declined: "Declined",
  cancelled: "Cancelled",
  completed: "Completed",
};
