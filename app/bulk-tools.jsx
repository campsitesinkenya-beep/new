"use client";
import { db, read } from "../lib/data";
import { inBulk, report } from "../lib/bulk";
import { CAMP_WARNING, changeMany, deleteMany, sureToDelete } from "./bulk";

// Counties and constituencies hold camps, so they are edited but not deleted.
export const deletable = {
  Campsites: "camp",
  Prices: "price",
  Photos: "photo",
  Destinations: "destination",
  "Camping types": "camping type",
  Amenities: "facility",
  Activities: "thing to do",
  Guides: "guide",
  FAQs: "question",
  "Group links": "link",
  Reviews: "review",
};
const shownOrHidden = [
  "Destinations",
  "Camping types",
  "Amenities",
  "Activities",
  "FAQs",
  "Group links",
];
export const sure = (section, n) =>
  sureToDelete(n, deletable[section], section === "Campsites" && CAMP_WARNING);
// Which records get a box to tick.
export function canPick(section, r, user, data) {
  if (["Claims", "Verification"].includes(section))
    return r.status === "pending";
  if (section !== "Users") return Boolean(deletable[section] && r.id);
  const role = data?.user_roles?.find((x) => x.user_id === r.id)?.role;
  return r.id !== user.id && ["owner", "camper"].includes(role);
}
// The buttons that work on every ticked record.
export function tools({ section, table, rows, run, nameOf }) {
  const go = (verb, job, ask) => (ids) =>
    (!ask || confirm(ask(ids.length))) &&
    run(async () => report(await job(ids), verb, nameOf));
  const set = (verb, value, ask) =>
    go(verb, (ids) => changeMany(table, ids, value), ask);
  const each = (verb, job, ask) =>
    go(
      verb,
      (ids) => inBulk(ids, ([id]) => read(job(id)).then(() => [id]), 1),
      ask,
    );
  const list = [];
  if (section === "Campsites")
    list.push(
      [
        "Publish",
        set(
          "published",
          { status: "published" },
          (n) => "Put " + n + " on the site?",
        ),
      ],
      [
        "Hide",
        set(
          "hidden",
          { status: "archived" },
          (n) => "Take " + n + " off the site?",
        ),
      ],
      [
        "Move to waiting",
        set(
          "moved to waiting",
          { status: "pending" },
          (n) => "Take " + n + " off the site until they are checked?",
        ),
      ],
    );
  if (section === "Guides") {
    // A guide keeps the date it was first published.
    const publish = (ids, more) =>
      changeMany("articles", ids, { status: "published", ...more });
    list.push(
      [
        "Publish",
        go("published", async (ids) => {
          const old = ids.filter(
            (id) => rows.find((r) => r.id === id)?.published_at,
          );
          const a = await publish(old);
          const b = await publish(
            ids.filter((id) => !old.includes(id)),
            { published_at: new Date().toISOString() },
          );
          return {
            done: [...a.done, ...b.done],
            failed: [...a.failed, ...b.failed],
          };
        }),
      ],
      ["Hide", set("hidden", { status: "draft" })],
    );
  }
  if (shownOrHidden.includes(section))
    list.push(
      ["Show", set("shown", { published: true })],
      ["Hide", set("hidden", { published: false })],
    );
  if (section === "Reviews")
    list.push(
      ["Approve", set("approved", { status: "approved" })],
      ["Reject", set("rejected", { status: "rejected" })],
    );
  if (section === "Photos")
    list.push(
      ["Mark as area photo", set("marked", { is_area_photo: true })],
      ["Mark as camp photo", set("marked", { is_area_photo: false })],
    );
  if (["Claims", "Verification"].includes(section))
    for (const approve of [true, false])
      list.push([
        approve ? "Approve" : "Reject",
        each(
          approve ? "approved" : "rejected",
          (id) =>
            section === "Claims"
              ? db.rpc("decide_claim", { claim: id, approve })
              : db.rpc("decide_verification", { req: id, approve }),
          (n) =>
            (approve ? "Approve " : "Reject ") +
            n +
            (approve && section === "Claims"
              ? "? Each person becomes the owner of the camp."
              : "?"),
        ),
      ]);
  if (section === "Users")
    for (const value of [true, false])
      list.push([
        value ? "Suspend" : "Restore",
        each(
          value ? "suspended" : "restored",
          (id) => db.rpc("set_user_suspended", { uid: id, value }),
          (n) =>
            (value ? "Suspend " : "Restore ") +
            n +
            (n === 1 ? " account?" : " accounts?"),
        ),
        value,
      ]);
  if (deletable[section])
    list.push([
      "Delete",
      (ids) =>
        sure(section, ids.length) &&
        run(async () =>
          report(await deleteMany(table, ids), "deleted", nameOf),
        ),
      true,
    ]);
  return list;
}
