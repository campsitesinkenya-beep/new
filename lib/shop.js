// Shop rules shared by the pages, the server and the tests.
export const ksh = (n) => "KSh " + Number(n).toLocaleString("en-KE");
export const MAX_QTY = 20;
export const statuses = {
  new: "Order placed",
  packed: "Packed",
  sent: "On the way",
  delivered: "Delivered",
  cancelled: "Cancelled",
  returned: "Returned",
};
export const payments = {
  unpaid: "Not paid yet",
  paid: "Paid",
  part_refunded: "Partly refunded",
  refunded: "Refunded",
};
export const statusName = (o) =>
  o.status === "sent" && o.pickup
    ? "Ready to collect"
    : o.status === "delivered" && o.pickup
      ? "Collected"
      : statuses[o.status];
export const steps = ["new", "packed", "sent", "delivered"];

export const settings = (value) => {
  const v = value || {};
  const whole = (n, most) =>
    Number.isInteger(+n) && +n > 0 && +n <= most ? +n : null;
  return {
    open: v.open === true,
    pay_on_delivery: v.pay_on_delivery === true,
    pickup: String(v.pickup || "").trim(),
    phone: String(v.phone || "").trim(),
    free_over: whole(v.free_over, 5000000),
    returns_days: whole(v.returns_days, 365),
  };
};
// What still has to be done before the shop can open.
export function missing({ products, areas, shop, online }) {
  const list = [];
  if (!products.some(canBuy))
    list.push("Give at least one item a price and some stock.");
  if (!areas.some((a) => a.active !== false) && !shop.pickup)
    list.push("Add a delivery area, or say where people can collect.");
  if (!shop.returns_days)
    list.push("Say how many days people have to send things back.");
  if (!shop.phone) list.push("Add a phone number for shop questions.");
  if (!online && !shop.pay_on_delivery)
    list.push(
      "Pick a way to pay: turn on pay on delivery, or set up Paystack on the server.",
    );
  return list;
}
export const canBuy = (p) =>
  p.price > 0 && p.stock > 0 && (p.status ?? "published") === "published";
export function stockNote(p) {
  if (!p.price) return "Ask for the price";
  if (p.stock < 1) return "Sold out";
  return p.stock <= 5 ? "Only " + p.stock + " left" : "In stock";
}

// The basket: a short list of {id, qty} kept on the device.
export const BASKET = "ck-basket-v1";
const id = /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/;
export function parseBasket(raw) {
  try {
    const list = JSON.parse(raw || "[]");
    if (!Array.isArray(list)) return [];
    const seen = new Map();
    for (const x of list)
      if (id.test(x?.id) && Number.isInteger(x.qty) && x.qty > 0)
        seen.set(x.id, Math.min(MAX_QTY, (seen.get(x.id) || 0) + x.qty));
    return [...seen].slice(0, 20).map(([key, qty]) => ({ id: key, qty }));
  } catch {
    return [];
  }
}
export function setQty(list, key, qty) {
  const next = Math.max(0, Math.min(MAX_QTY, Math.trunc(qty) || 0));
  if (!next) return list.filter((x) => x.id !== key);
  return list.some((x) => x.id === key)
    ? list.map((x) => (x.id === key ? { ...x, qty: next } : x))
    : [...list, { id: key, qty: next }];
}
// Matches the basket with today's prices and stock.
export function price(list, products) {
  const known = new Map(products.map((p) => [p.id, p]));
  const lines = list.map(({ id: key, qty }) => {
    const p = known.get(key);
    const problem =
      !p || !p.price
        ? "This is no longer for sale."
        : p.stock < 1
          ? "This is sold out."
          : p.stock < qty
            ? "Only " + p.stock + " left."
            : "";
    return { id: key, qty, product: p, problem, sum: (p?.price || 0) * qty };
  });
  return {
    lines,
    count: list.reduce((n, x) => n + x.qty, 0),
    subtotal: lines.reduce((n, x) => n + x.sum, 0),
    ok: lines.length > 0 && lines.every((x) => !x.problem),
  };
}
export const deliveryFee = (area, subtotal, shop) =>
  !area ||
  area.id === "pickup" ||
  (shop.free_over && subtotal >= shop.free_over)
    ? 0
    : area.fee;

// Private order links look like /shop/order#CKS-1234ABCD/<secret>.
export const orderPath = (o) => "/shop/order#" + o.reference + "/" + o.token;
export function parseOrder(hash) {
  const [ref, token, ...more] = String(hash).replace(/^#/, "").split("/");
  return !more.length && /^CKS-[0-9A-F]{8}$/i.test(ref) && id.test(token)
    ? { ref: ref.toUpperCase(), token }
    : null;
}
export const kenyanPhone = (v) =>
  /^(\+?254|0)[17]\d{8}$/.test(String(v).replace(/[ ()-]/g, ""));
