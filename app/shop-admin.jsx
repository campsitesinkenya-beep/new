"use client";
import { useEffect, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  MessageCircle,
  Phone,
  Plus,
  Trash2,
} from "lucide-react";
import { db, read } from "../lib/data";
import { photo } from "../lib/upload";
import { picture } from "../lib/pictures";
import { slugify } from "../lib/imports";
import { inBulk, report } from "../lib/bulk";
import {
  BulkBar,
  changeMany,
  deleteMany,
  sureToDelete,
  Tick,
  usePicked,
} from "./bulk";
import { whatsappNumber } from "../lib/stays";
import {
  ksh,
  missing,
  orderPath,
  payments,
  settings,
  statusName,
  stockNote,
} from "../lib/shop";
import "./shop/admin.css";

const when = (d) =>
  new Date(d).toLocaleString("en-GB", {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Africa/Nairobi",
  });
const sendMail = () =>
  fetch("/api/shop/mail", { method: "POST" }).catch(() => {});
async function load() {
  const [products, categories, areas, setup, orders, pay] = await Promise.all([
    read(db.from("shop_products").select("*").order("sort").order("name")),
    read(db.from("shop_categories").select("*").order("sort")),
    read(db.from("shop_areas").select("*").order("sort")),
    read(
      db
        .from("site_settings")
        .select("value,updated_at")
        .eq("key", "shop")
        .maybeSingle(),
    ),
    read(
      db
        .from("shop_orders")
        .select("*,shop_order_items(name,qty,price),shop_order_events(*)")
        .order("created_at", { ascending: false })
        .limit(300),
    ),
    fetch("/api/shop/ready")
      .then((r) => r.json())
      .catch(() => ({})),
  ]);
  return {
    products,
    categories,
    areas,
    orders,
    shop: settings(setup?.value),
    raw: setup?.value || {},
    saved: setup,
    ready: pay,
  };
}
export default function ShopAdmin({ user, q }) {
  const [data, set] = useState(null),
    [tab, open] = useState("Orders"),
    [msg, say] = useState(null),
    [busy, wait] = useState(false);
  useEffect(() => {
    load()
      .then(set)
      .catch((e) =>
        say({
          bad: true,
          text: ["42P01", "PGRST205"].includes(e.code)
            ? "The shop needs a database update before you can use it."
            : e.message,
        }),
      );
  }, []);
  async function run(job, done = "Saved.") {
    if (busy) return false;
    wait(true);
    say(null);
    try {
      const said = await job();
      set(await load());
      say({ text: typeof said === "string" ? said : done });
      return true;
    } catch (e) {
      say({ bad: true, text: e.message });
      return false;
    } finally {
      wait(false);
    }
  }
  if (!data)
    return (
      <p className={msg ? "field-error" : undefined} role="status">
        {msg?.text || "Opening the shop…"}
      </p>
    );
  const waiting = data.orders.filter(
    (o) =>
      o.status === "new" && (o.method === "delivery" || o.payment === "paid"),
  ).length;
  const View = { Orders, Items, Delivery, "Shop setup": Setup }[tab];
  return (
    <div className="management shop-admin">
      <div className="switches">
        {["Orders", "Items", "Delivery", "Shop setup"].map((x) => (
          <button key={x} aria-pressed={tab === x} onClick={() => open(x)}>
            {x}
            {x === "Orders" && waiting > 0 && " · " + waiting + " to pack"}
          </button>
        ))}
      </div>
      {!data.shop.open && tab !== "Shop setup" && (
        <p className="shop-closed">
          The shop is closed. Visitors can look but not buy.{" "}
          <button className="text-button" onClick={() => open("Shop setup")}>
            See what is left to do
          </button>
        </p>
      )}
      <p role="status" className={msg?.bad ? "field-error" : "shop-said"}>
        {busy ? "Saving…" : msg?.text}
      </p>
      <fieldset disabled={busy}>
        <View key={tab} {...{ data, run, user, q }} />
      </fieldset>
    </div>
  );
}

const next = {
  new: ["packed", "Mark as packed"],
  packed: ["sent", "Mark as sent"],
  sent: ["delivered", "Mark as delivered"],
};
const views = {
  "To do": (o) =>
    ["new", "packed", "sent"].includes(o.status) &&
    (o.method === "delivery" || o.payment !== "unpaid"),
  "Not paid": (o) =>
    o.status === "new" && o.method === "online" && o.payment === "unpaid",
  Done: (o) => ["delivered", "returned"].includes(o.status),
  Cancelled: (o) => o.status === "cancelled",
  All: () => true,
};
function Orders({ data, run, q }) {
  const [view, show] = useState("To do"),
    [at, open] = useState(null);
  const order = data.orders.find((o) => o.id === at);
  const list = data.orders.filter(
    (o) =>
      views[view](o) &&
      [o.reference, o.name, o.phone, o.area_name]
        .join(" ")
        .toLowerCase()
        .includes(q.trim().toLowerCase()),
  );
  const pick = usePicked(list.map((o) => o.id));
  if (order) return <Order {...{ order, run }} close={() => open(null)} />;
  const nameOf = (id) => data.orders.find((o) => o.id === id)?.reference;
  // Paid orders, and orders paid on delivery, can move on together.
  const move = (step, verb, from) => [
    "Mark as " + verb,
    (ids) =>
      run(async () => {
        const result = await inBulk(
          ids,
          async ([id]) => {
            const o = data.orders.find((x) => x.id === id);
            if (!from.includes(o.status))
              throw Error("This order is " + statusName(o).toLowerCase() + ".");
            await read(db.rpc("shop_set_order", { oid: id, next: step }));
            return [id];
          },
          1,
        );
        sendMail();
        pick.none();
        return report(result, "marked as " + verb, nameOf);
      }),
  ];
  const actions = [
    move("packed", "packed", ["new"]),
    move("sent", "sent", ["new", "packed"]),
    move("delivered", "delivered", ["new", "packed", "sent"]),
    [
      "Cancel",
      (ids) =>
        confirm(
          "Cancel " +
            ids.length +
            (ids.length === 1 ? " order" : " orders") +
            "? The items go back in stock. Refund paid orders in Paystack.",
        ) && move("cancelled", "cancelled", ["new", "packed", "sent"])[1](ids),
      true,
    ],
  ];
  return (
    <>
      <div className="switches">
        {Object.keys(views).map((x) => (
          <button key={x} aria-pressed={view === x} onClick={() => show(x)}>
            {x} · {data.orders.filter(views[x]).length}
          </button>
        ))}
      </div>
      <BulkBar
        pick={pick}
        shown={list.map((o) => o.id)}
        total={list.length}
        actions={actions}
      />
      {list.map((o) => (
        <div className="shop-pickrow" key={o.id}>
          <Tick pick={pick} id={o.id} name={o.reference} />
          <button className="shop-entry" onClick={() => open(o.id)}>
            <span>
              <b>{o.name}</b>
              <small>
                {o.reference} · {when(o.created_at)}
                {o.mode === "test" && " · Test"}
              </small>
            </span>
            <span>
              {o.shop_order_items.map((x) => x.qty + " × " + x.name).join(", ")}
              <small>{o.area_name}</small>
            </span>
            <span>
              <b>{ksh(o.total)}</b>
              <small>
                {statusName(o)} · {payments[o.payment]}
              </small>
            </span>
            <ArrowRight size={18} aria-hidden="true" />
          </button>
        </div>
      ))}
      {!list.length && <p>No orders here.</p>}
    </>
  );
}
function Order({ order: o, run, close }) {
  const [note, write] = useState(""),
    [hidden, hide] = useState(false);
  const wa = whatsappNumber(o.phone);
  const unpaid = o.method === "online" && o.payment === "unpaid";
  const act = (step, done, more = {}) =>
    run(async () => {
      await read(
        db.rpc("shop_set_order", {
          oid: o.id,
          next: step,
          words: note || null,
          ...more,
        }),
      );
      write("");
      sendMail();
    }, done);
  const step = next[o.status];
  return (
    <article className="shop-one">
      <button className="text-button" onClick={close}>
        <ArrowLeft size={17} aria-hidden="true" /> All orders
      </button>
      <div className="line">
        <h3>
          {o.reference} · {statusName(o)}
        </h3>
        <b>
          {o.method === "delivery" && o.payment === "unpaid"
            ? "Collect " + ksh(o.total) + " on delivery"
            : payments[o.payment]}
        </b>
      </div>
      <div className="shop-two">
        <section>
          <h4>Pack this</h4>
          <ul>
            {o.shop_order_items.map((x) => (
              <li key={x.name}>
                <b>{x.qty} ×</b> {x.name} <small>{ksh(x.price * x.qty)}</small>
              </li>
            ))}
          </ul>
          <p>
            Delivery {ksh(o.delivery_fee)} · Total <b>{ksh(o.total)}</b>
          </p>
          {o.note && <p>Customer says: {o.note}</p>}
        </section>
        <section>
          <h4>{o.pickup ? "They will collect it" : "Send it to"}</h4>
          <p>
            <b>{o.name}</b>
            <br />
            {o.phone}
            {o.email && (
              <>
                <br />
                {o.email}
              </>
            )}
          </p>
          {!o.pickup && (
            <p>
              {o.area_name}
              <br />
              {o.address}
            </p>
          )}
          <p className="shop-contact">
            <a href={"tel:" + o.phone}>
              <Phone size={16} aria-hidden="true" /> Call
            </a>
            {wa && (
              <a
                target="_blank"
                rel="noopener noreferrer"
                href={
                  "https://wa.me/" +
                  wa +
                  "?text=" +
                  encodeURIComponent(
                    "Hello " +
                      o.name +
                      ", this is Campsites in Kenya about your order " +
                      o.reference +
                      ". ",
                  )
                }
              >
                <MessageCircle size={16} aria-hidden="true" /> WhatsApp
              </a>
            )}
            <a href={orderPath(o)} target="_blank" rel="noopener noreferrer">
              Customer’s page
            </a>
          </p>
        </section>
      </div>
      <label>
        Message to add (optional)
        <textarea
          rows={2}
          maxLength={500}
          value={note}
          onChange={(e) => write(e.target.value)}
          placeholder="For example: Your rider is Ali, 0712 345 678"
        />
      </label>
      <label className="shop-tick">
        <input
          type="checkbox"
          checked={hidden}
          onChange={(e) => hide(e.target.checked)}
        />
        Only the team can see this message
      </label>
      <div className="shop-acts">
        {step && !unpaid && (
          <button
            className="primary"
            disabled={hidden && Boolean(note)}
            onClick={() => act(step[0], "Done. The customer can see it.")}
          >
            {o.pickup && step[0] === "sent"
              ? "Mark as ready to collect"
              : o.pickup && step[0] === "delivered"
                ? "Mark as collected"
                : step[1]}
          </button>
        )}
        {note && (
          <button onClick={() => act("note", "Message added.", { hidden })}>
            Add message only
          </button>
        )}
        {o.method === "delivery" &&
          o.payment === "unpaid" &&
          !["cancelled", "returned"].includes(o.status) && (
            <button onClick={() => act("paid", "Marked as paid.")}>
              They have paid
            </button>
          )}
        {o.status === "delivered" && (
          <button
            onClick={() =>
              act("returned", "Return saved.", {
                restock: confirm(
                  "Can these items be sold again? OK puts them back in stock.",
                ),
              })
            }
          >
            They sent it back
          </button>
        )}
        {o.method === "delivery" && o.payment === "paid" && (
          <button
            onClick={() =>
              confirm("Have you given the money back?") &&
              act("refunded", "Refund saved.")
            }
          >
            I gave the money back
          </button>
        )}
        {["new", "packed", "sent"].includes(o.status) && (
          <button
            onClick={() =>
              confirm(
                "Cancel this order? The items go back in stock." +
                  (o.payment === "paid" && o.method === "online"
                    ? " You must also refund it in Paystack."
                    : ""),
              ) && act("cancelled", "Order cancelled.")
            }
          >
            Cancel order
          </button>
        )}
      </div>
      {unpaid && o.status === "new" && (
        <p>
          Waiting for the payment. The items go back on sale at{" "}
          {when(o.held_until)}.
        </p>
      )}
      {o.method === "online" && o.payment === "paid" && (
        <p>
          <small>
            To return money for this order, open Paystack and refund {o.pay_ref}
            . It shows here by itself.
          </small>
        </p>
      )}
      <h4>What has happened</h4>
      <ol className="shop-history">
        {[...o.shop_order_events]
          .sort((a, b) => b.id - a.id)
          .map((e) => (
            <li key={e.id}>
              <small>{when(e.created_at)}</small>{" "}
              <b>
                {{ paid: "Paid", refunded: "Refund", note: "Message" }[
                  e.status
                ] || statusName({ status: e.status, pickup: o.pickup })}
              </b>
              {e.team_only && " · team only"} {e.note}
            </li>
          ))}
      </ol>
    </article>
  );
}

const blank = {
  name: "",
  slug: "",
  category_id: "",
  summary: "",
  body: "",
  care: "",
  price: "",
  was_price: "",
  stock: 0,
  images: [],
  specs: [],
  status: "draft",
  featured: false,
  sort: 100,
};
function Items({ data, run, user, q }) {
  const [item, edit] = useState(null);
  const list = data.products.filter((p) =>
    (p.name + " " + p.status).toLowerCase().includes(q.trim().toLowerCase()),
  );
  const pick = usePicked(list.map((p) => p.id));
  const nameOf = (id) => data.products.find((p) => p.id === id)?.name;
  const many = (job, verb) =>
    run(async () => {
      const result = await job();
      pick.none();
      return report(result, verb, nameOf);
    });
  const status = (value, verb) => (ids) =>
    many(() => changeMany("shop_products", ids, { status: value }), verb);
  const actions = [
    ["Put on the shop", status("published", "put on the shop")],
    ["Hide", status("draft", "hidden")],
    ["Mark as old", status("archived", "marked as old")],
    [
      "Set stock",
      (ids) => {
        const n = prompt("How many of each do you have?");
        if (n === null) return;
        if (!/^\d{1,5}$/.test(n.trim())) return alert("Type a whole number.");
        many(
          () => changeMany("shop_products", ids, { stock: Number(n) }),
          "updated",
        );
      },
    ],
    [
      "Delete",
      (ids) =>
        sureToDelete(ids.length, "item") &&
        many(() => deleteMany("shop_products", ids), "deleted"),
      true,
    ],
  ];
  if (item)
    return (
      <Editor
        key={item.id || "new"}
        {...{ item, data, run, user }}
        close={() => edit(null)}
      />
    );
  return (
    <>
      <div className="line">
        <h3>{data.products.length} items</h3>
        <button className="primary" onClick={() => edit(blank)}>
          <Plus size={17} aria-hidden="true" /> Add an item
        </button>
      </div>
      <BulkBar
        pick={pick}
        shown={list.map((p) => p.id)}
        total={list.length}
        actions={actions}
      />
      {list.map((p) => (
        <div className="shop-pickrow" key={p.id}>
          <Tick pick={pick} id={p.id} name={p.name} />
          <button className="shop-entry" onClick={() => edit(p)}>
            <span className="shop-thumb">
              {p.images[0] && (
                <img {...picture(p.images[0].url, "64px")} alt="" />
              )}
            </span>
            <span>
              <b>{p.name}</b>
              <small>
                {
                  {
                    draft: "Hidden",
                    published: "On the shop",
                    archived: "Old",
                  }[p.status]
                }
              </small>
            </span>
            <span>
              <b>{p.price ? ksh(p.price) : "No price yet"}</b>
              <small>
                {p.stock} in stock
                {p.price && p.stock <= 5 ? " · " + stockNote(p) : ""}
              </small>
            </span>
            <ArrowRight size={18} aria-hidden="true" />
          </button>
        </div>
      ))}
      {!list.length && <p>No items match.</p>}
      <Shelves {...{ data, run }} />
    </>
  );
}
function Shelves({ data, run }) {
  const add = (e) => {
    e.preventDefault();
    const form = e.currentTarget,
      v = Object.fromEntries(new FormData(form));
    run(async () => {
      await read(
        db.from("shop_categories").insert({
          name: v.name,
          slug: slugify(v.name),
          intro: v.intro || null,
          sort: 100,
        }),
      );
      form.reset();
    }, "Kind of gear added.");
  };
  return (
    <details>
      <summary>Kinds of gear · {data.categories.length}</summary>
      {data.categories.map((c) => (
        <div className="line" key={c.id}>
          <span>
            {c.name} ·{" "}
            {data.products.filter((p) => p.category_id === c.id).length} items
          </span>
          <span>
            <button
              onClick={() => {
                const name = prompt("New name", c.name);
                if (name?.trim())
                  run(() =>
                    read(
                      db
                        .from("shop_categories")
                        .update({ name: name.trim() })
                        .eq("id", c.id)
                        .select()
                        .single(),
                    ),
                  );
              }}
            >
              Rename
            </button>
            <button
              onClick={() =>
                confirm("Delete " + c.name + "? Its items stay in the shop.") &&
                run(
                  () =>
                    read(
                      db
                        .from("shop_categories")
                        .delete()
                        .eq("id", c.id)
                        .select()
                        .single(),
                    ),
                  "Deleted.",
                )
              }
            >
              Delete
            </button>
          </span>
        </div>
      ))}
      <form className="shop-inline" onSubmit={add}>
        <input
          name="name"
          required
          minLength={2}
          maxLength={60}
          placeholder="Name, like Chairs"
          aria-label="Name"
        />
        <input
          name="intro"
          maxLength={400}
          placeholder="One line about it"
          aria-label="One line about it"
        />
        <button>Add</button>
      </form>
    </details>
  );
}
function Editor({ item, data, run, user, close }) {
  const [v, set] = useState({
      ...item,
      price: item.price ?? "",
      was_price: item.was_price ?? "",
      category_id: item.category_id ?? "",
    }),
    [note, say] = useState("");
  const put = (key) => (e) =>
    set({
      ...v,
      [key]: e.target.type === "checkbox" ? e.target.checked : e.target.value,
    });
  async function add(e) {
    const files = [...e.target.files].slice(0, 8 - v.images.length);
    e.target.value = "";
    say("Adding photos…");
    try {
      const added = [];
      for (const f of files)
        added.push({ url: await photo(f, user.id), alt: v.name || "" });
      set((old) => ({ ...old, images: [...old.images, ...added] }));
      say("");
    } catch (err) {
      say(err.message);
    }
  }
  async function save(e) {
    e.preventDefault();
    const whole = (x) => (x === "" || x === null ? null : Number(x));
    const row = {
      name: v.name.trim(),
      slug: v.slug || slugify(v.name),
      category_id: v.category_id || null,
      summary: v.summary.trim(),
      body: v.body?.trim() || null,
      care: v.care?.trim() || null,
      price: whole(v.price),
      was_price: whole(v.was_price),
      images: v.images,
      specs: v.specs.filter(([a, b]) => a.trim() && b.trim()),
      status: v.status,
      featured: v.featured,
      sort: Number(v.sort) || 100,
    };
    if (row.was_price && !(row.was_price > row.price))
      return say("The old price must be higher than the price now.");
    // Stock is only sent when it was changed here, so a sale made while this
    // form was open is not undone.
    if (!item.id || Number(v.stock) !== item.stock)
      row.stock = Number(v.stock) || 0;
    const ok = await run(async () => {
      let query = item.id
        ? db.from("shop_products").update(row).eq("id", item.id)
        : db.from("shop_products").insert(row);
      if (item.id && "stock" in row) query = query.eq("stock", item.stock);
      const { data: saved, error } = await query.select("id");
      if (error)
        throw Error(
          error.code === "23505"
            ? "Another item already has this name. Change it a little."
            : error.message,
        );
      if (!saved.length)
        throw Error(
          "Someone bought this item while you were editing. Go back and open it again.",
        );
    });
    if (ok) close();
  }
  return (
    <form className="shop-edit" onSubmit={save}>
      <button type="button" className="text-button" onClick={close}>
        <ArrowLeft size={17} aria-hidden="true" /> All items
      </button>
      <h3>{item.id ? item.name : "New item"}</h3>
      <div className="shop-two">
        <label>
          Name
          <input
            value={v.name}
            onChange={put("name")}
            required
            minLength={2}
            maxLength={120}
          />
        </label>
        <label>
          Kind of gear
          <select value={v.category_id} onChange={put("category_id")}>
            <option value="">None</option>
            {data.categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </label>
        <label>
          Price in shillings
          <input
            type="number"
            min="1"
            max="5000000"
            step="1"
            value={v.price}
            onChange={put("price")}
          />
          <small>Leave empty to show “Ask for the price”.</small>
        </label>
        <label>
          Old price, if it is on offer
          <input
            type="number"
            min="1"
            max="5000000"
            step="1"
            value={v.was_price}
            onChange={put("was_price")}
          />
          <small>Only use a price you really sold it at.</small>
        </label>
        <label>
          How many do you have?
          <input
            type="number"
            min="0"
            max="100000"
            step="1"
            value={v.stock}
            onChange={put("stock")}
            required
          />
        </label>
        <label>
          Show it
          <select value={v.status} onChange={put("status")}>
            <option value="draft">Hidden, still working on it</option>
            <option value="published">On the shop</option>
            <option value="archived">Old, no longer sold</option>
          </select>
        </label>
      </div>
      <label>
        One line about it
        <input
          value={v.summary}
          onChange={put("summary")}
          required
          minLength={5}
          maxLength={200}
        />
      </label>
      <label>
        More about it
        <textarea
          rows={5}
          value={v.body ?? ""}
          onChange={put("body")}
          maxLength={6000}
        />
      </label>
      <label>
        How to look after it
        <textarea
          rows={2}
          value={v.care ?? ""}
          onChange={put("care")}
          maxLength={1000}
        />
      </label>
      <h4>Photos</h4>
      <div className="shop-pics">
        {v.images.map((x, i) => (
          <figure key={x.url}>
            <img {...picture(x.url, "110px")} alt="" />
            <input
              aria-label={"What photo " + (i + 1) + " shows"}
              placeholder="What it shows"
              maxLength={160}
              value={x.alt}
              onChange={(e) =>
                set({
                  ...v,
                  images: v.images.map((y, n) =>
                    n === i ? { ...y, alt: e.target.value } : y,
                  ),
                })
              }
            />
            <span>
              {i > 0 && (
                <button
                  type="button"
                  onClick={() =>
                    set({
                      ...v,
                      images: [x, ...v.images.filter((_, n) => n !== i)],
                    })
                  }
                >
                  Make first
                </button>
              )}
              <button
                type="button"
                aria-label={"Remove photo " + (i + 1)}
                onClick={() =>
                  set({ ...v, images: v.images.filter((_, n) => n !== i) })
                }
              >
                <Trash2 size={16} aria-hidden="true" />
              </button>
            </span>
          </figure>
        ))}
        {v.images.length < 8 && (
          <label className="shop-addpic">
            <Plus size={22} aria-hidden="true" /> Add photos
            <input
              type="file"
              multiple
              accept="image/webp,image/jpeg,image/png"
              onChange={add}
            />
          </label>
        )}
      </div>
      <h4>Size and details</h4>
      {v.specs.map((row, i) => (
        <div className="shop-inline" key={i}>
          {[0, 1].map((n) => (
            <input
              key={n}
              value={row[n]}
              maxLength={120}
              placeholder={n ? "2.4 kg" : "Weight"}
              aria-label={n ? "Value" : "Detail"}
              onChange={(e) =>
                set({
                  ...v,
                  specs: v.specs.map((r, k) =>
                    k === i
                      ? n
                        ? [r[0], e.target.value]
                        : [e.target.value, r[1]]
                      : r,
                  ),
                })
              }
            />
          ))}
          <button
            type="button"
            aria-label="Remove this line"
            onClick={() =>
              set({ ...v, specs: v.specs.filter((_, k) => k !== i) })
            }
          >
            <Trash2 size={16} aria-hidden="true" />
          </button>
        </div>
      ))}
      {v.specs.length < 20 && (
        <button
          type="button"
          onClick={() => set({ ...v, specs: [...v.specs, ["", ""]] })}
        >
          <Plus size={16} aria-hidden="true" /> Add a line
        </button>
      )}
      <label className="shop-tick">
        <input
          type="checkbox"
          checked={v.featured}
          onChange={put("featured")}
        />
        Show it near the top of the shop
      </label>
      {note && (
        <p role="status" className="field-error">
          {note}
        </p>
      )}
      <div className="shop-acts">
        <button className="primary" type="submit">
          Save item
        </button>
        {item.id && (
          <button
            type="button"
            onClick={async () => {
              if (
                confirm(
                  "Delete " +
                    item.name +
                    " for good? Past orders keep its name.",
                ) &&
                (await run(
                  () =>
                    read(
                      db
                        .from("shop_products")
                        .delete()
                        .eq("id", item.id)
                        .select("id")
                        .single(),
                    ),
                  "Deleted.",
                ))
              )
                close();
            }}
          >
            Delete item
          </button>
        )}
      </div>
    </form>
  );
}

function Delivery({ data, run }) {
  const save = (area) => (e) => {
    e.preventDefault();
    const form = e.currentTarget,
      v = Object.fromEntries(new FormData(form));
    const row = {
      name: v.name.trim(),
      fee: Number(v.fee),
      time: v.time.trim() || null,
      active: v.active === "on",
    };
    run(async () => {
      await read(
        area
          ? db
              .from("shop_areas")
              .update(row)
              .eq("id", area.id)
              .select()
              .single()
          : db
              .from("shop_areas")
              .insert({ ...row, sort: 10 * (data.areas.length + 1) }),
      );
      if (!area) form.reset();
    });
  };
  return (
    <>
      <h3>Where you deliver</h3>
      <p>
        Shoppers pick one of these at checkout. Put 0 if delivery there is free.
      </p>
      {[...data.areas, null].map((a) => (
        <form
          className="shop-inline shop-area"
          key={a?.id || "new"}
          onSubmit={save(a)}
        >
          <label>
            Place
            <input
              name="name"
              defaultValue={a?.name}
              required
              minLength={2}
              maxLength={80}
              placeholder="Nairobi"
            />
          </label>
          <label>
            Price
            <input
              name="fee"
              type="number"
              min="0"
              max="100000"
              step="1"
              defaultValue={a?.fee}
              required
              placeholder="300"
            />
          </label>
          <label>
            How long
            <input
              name="time"
              defaultValue={a?.time || ""}
              maxLength={80}
              placeholder="1 to 2 days"
            />
          </label>
          <label className="shop-tick">
            <input
              type="checkbox"
              name="active"
              defaultChecked={a?.active ?? true}
            />
            On
          </label>
          <button>{a ? "Save" : "Add place"}</button>
          {a && (
            <button
              type="button"
              aria-label={"Delete " + a.name}
              onClick={() =>
                confirm("Delete " + a.name + "?") &&
                run(
                  () =>
                    read(
                      db
                        .from("shop_areas")
                        .delete()
                        .eq("id", a.id)
                        .select()
                        .single(),
                    ),
                  "Deleted.",
                )
              }
            >
              <Trash2 size={16} aria-hidden="true" />
            </button>
          )}
        </form>
      ))}
    </>
  );
}

function Setup({ data, run }) {
  const { shop, ready } = data;
  const todo = missing({ ...data, online: ready.online });
  const store = (value, done) =>
    run(async () => {
      const { data: saved, error } = await db
        .from("site_settings")
        .update({ value: { ...data.raw, ...value } })
        .eq("key", "shop")
        .eq("updated_at", data.saved.updated_at)
        .select("key");
      if (error) throw error;
      if (!saved.length)
        throw Error("Someone else changed this. Open the page again.");
    }, done);
  return (
    <>
      <section className="shop-switch" data-open={shop.open ? "" : undefined}>
        <h3>{shop.open ? "The shop is open" : "The shop is closed"}</h3>
        {todo.length > 0 ? (
          <>
            <p>Do these first:</p>
            <ul>
              {todo.map((x) => (
                <li key={x}>{x}</li>
              ))}
            </ul>
          </>
        ) : (
          !shop.open && (
            <p>
              <Check size={17} aria-hidden="true" /> Everything is ready.
            </p>
          )
        )}
        {shop.open ? (
          <button
            onClick={() =>
              confirm("Close the shop? People will not be able to buy.") &&
              store({ open: false }, "The shop is closed.")
            }
          >
            Close the shop
          </button>
        ) : (
          <button
            className="primary"
            disabled={todo.length > 0}
            onClick={() => store({ open: true }, "The shop is open!")}
          >
            Open the shop
          </button>
        )}
      </section>
      <form
        className="shop-edit"
        onSubmit={(e) => {
          e.preventDefault();
          const v = Object.fromEntries(new FormData(e.currentTarget));
          store({
            pay_on_delivery: v.pay_on_delivery === "on",
            pickup: v.pickup.trim(),
            phone: v.phone.trim(),
            free_over: Number(v.free_over) || null,
            returns_days: Number(v.returns_days) || null,
          });
        }}
      >
        <h3>How people pay</h3>
        <p>
          Pay now with M-PESA or card:{" "}
          <b>
            {ready.online
              ? "on" + (ready.test ? ", in test mode" : "")
              : "off. The server needs the Paystack settings."}
          </b>
        </p>
        <label className="shop-tick">
          <input
            type="checkbox"
            name="pay_on_delivery"
            defaultChecked={shop.pay_on_delivery}
          />
          Let people pay when they get their order
        </label>
        <h3>Your rules</h3>
        <div className="shop-two">
          <label>
            Days to send things back
            <input
              name="returns_days"
              type="number"
              min="1"
              max="365"
              defaultValue={shop.returns_days ?? ""}
            />
          </label>
          <label>
            Free delivery when they spend
            <input
              name="free_over"
              type="number"
              min="1"
              max="5000000"
              defaultValue={shop.free_over ?? ""}
              placeholder="Leave empty for never"
            />
          </label>
          <label>
            Phone number for shop questions
            <input
              name="phone"
              type="tel"
              defaultValue={shop.phone}
              maxLength={30}
            />
          </label>
          <label>
            Where people can collect
            <input
              name="pickup"
              defaultValue={shop.pickup}
              maxLength={160}
              placeholder="Leave empty if they cannot"
            />
          </label>
        </div>
        <p>
          Order emails:{" "}
          <b>
            {ready.email
              ? "on"
              : "off. New orders still show in your notifications."}
          </b>
        </p>
        <button className="primary">Save</button>
      </form>
    </>
  );
}
