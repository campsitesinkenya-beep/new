"use client";
import { useEffect, useState } from "react";
import { ExternalLink, Mail, Phone, Plus } from "lucide-react";
import { db, read } from "../lib/data";
import { report } from "../lib/bulk";
import { Editor, load as loadSection, schema } from "./admin";
import {
  BulkBar,
  CAMP_WARNING,
  changeMany,
  deleteMany,
  sureToDelete,
  Tick,
  usePicked,
} from "./bulk";

const views = {
  pending: "Waiting",
  draft: "Not finished",
  rejected: "Rejected",
  archived: "Hidden",
};
const load = () =>
  read(
    db
      .from("campsites")
      .select(
        "*,counties(name),constituencies(name),campsite_private(contact_email),campsite_images(id,url),campsite_categories(camping_categories(name))",
      )
      .in("status", Object.keys(views))
      .order("created_at", { ascending: false })
      .limit(1000),
  );
// What a listing still needs before campers can use it.
export const gaps = (c) =>
  [
    !c.phone && !c.whatsapp && !c.public_email && "no contact",
    !(c.lat && c.lng) && "no map pin",
    !c.county_id && "no county",
    !(c.description || c.summary) && "no description",
    !c.campsite_categories?.length && "no camping style",
  ].filter(Boolean);

export default function Approvals({ user, q, count }) {
  const [rows, set] = useState(null),
    [view, show] = useState("pending"),
    [limit, more] = useState(30),
    [edit, open] = useState(null),
    [msg, say] = useState(""),
    [busy, wait] = useState(false);
  const refresh = async () => {
    const next = await load();
    set(next);
    count(next.filter((c) => c.status === "pending").length);
  };
  useEffect(() => {
    let live = true;
    load()
      .then((next) => live && set(next))
      .catch((e) => live && say(e.message));
    return () => {
      live = false;
    };
  }, []);
  const list = (rows || []).filter(
    (c) =>
      c.status === view &&
      [c.name, c.town, c.counties?.name, c.phone, c.public_email]
        .join(" ")
        .toLowerCase()
        .includes(q.trim().toLowerCase()),
  );
  const pick = usePicked(list.map((c) => c.id));
  const nameOf = (id) => rows.find((c) => c.id === id)?.name || "A camp";
  async function run(job) {
    if (busy) return;
    wait(true);
    say("Saving…");
    try {
      say((await job()) || "Saved.");
      await refresh();
      open(null);
      pick.none();
    } catch (e) {
      say(e.message);
    } finally {
      wait(false);
    }
  }
  const to = (status, verb, extra) => (ids) =>
    run(async () =>
      report(
        await changeMany(
          "campsites",
          ids,
          { status, ...extra },
          // Skips camps that somebody else has just dealt with.
          (query) => query.eq("status", view),
        ),
        verb,
        nameOf,
      ),
    );
  const approve = (ids) => {
    const weak = rows.filter((c) => ids.includes(c.id) && gaps(c).length);
    if (
      confirm(
        "Put " +
          (ids.length === 1 ? nameOf(ids[0]) : ids.length + " camps") +
          " on the site?" +
          (weak.length
            ? " " +
              (weak.length === 1 ? "1 camp has" : weak.length + " camps have") +
              " something missing."
            : ""),
      )
    )
      to("published", "published", { rejection_reason: null })(ids);
  };
  const reject = (ids) => {
    const why = prompt(
      "Why? The owner sees this if they have an account. You can leave it empty.",
      "",
    );
    if (why !== null)
      to("rejected", "rejected", {
        rejection_reason: why.trim().slice(0, 500) || null,
      })(ids);
  };
  const remove = (ids) =>
    sureToDelete(ids.length, "camp", CAMP_WARNING) &&
    run(async () =>
      report(await deleteMany("campsites", ids), "deleted", nameOf),
    );
  const actions = [
    ["Publish", approve],
    ...(view === "rejected" ? [] : [["Reject", reject]]),
    ...(view === "pending"
      ? []
      : [["Move to waiting", to("pending", "moved to waiting")]]),
    ...(view === "archived" ? [] : [["Hide", to("archived", "hidden")]]),
    ["Delete", remove, true],
  ];
  async function start(row) {
    wait(true);
    say("Opening…");
    try {
      open({ row, data: await loadSection("Campsites") });
      say("");
    } catch (e) {
      say(e.message);
    } finally {
      wait(false);
    }
  }
  if (!rows) return <p role="status">{msg || "Loading camps…"}</p>;
  if (edit) {
    const [table, fields] = schema.Campsites;
    return (
      <div className="management">
        <p role="status">{msg}</p>
        <fieldset disabled={busy}>
          <Editor
            {...{ user, table, fields }}
            section="Campsites"
            data={edit.data}
            row={edit.row}
            run={run}
            close={() => {
              say("");
              open(null);
            }}
          />
        </fieldset>
      </div>
    );
  }
  return (
    <div className="management">
      <div className="switches">
        {Object.entries(views).map(([key, name]) => (
          <button
            key={key}
            aria-pressed={view === key}
            onClick={() => {
              show(key);
              more(30);
            }}
          >
            {name} · {rows.filter((c) => c.status === key).length}
          </button>
        ))}
      </div>
      <fieldset disabled={busy}>
        <div className="line">
          <h3>
            {views[view]} · {list.length}
          </h3>
          <button
            className="primary"
            onClick={() => start({ status: "pending" })}
          >
            <Plus size={16} aria-hidden="true" /> Add a camp
          </button>
        </div>
        <p role="status">{msg}</p>
        <BulkBar
          pick={pick}
          shown={list.slice(0, limit).map((c) => c.id)}
          total={list.length}
          actions={actions}
          busy={busy}
        />
        {list.slice(0, limit).map((c) => (
          <article className="entry bulk-row" key={c.id}>
            <Tick pick={pick} id={c.id} name={c.name} />
            <details>
              <summary>
                <span>
                  <b>{c.name}</b>
                  <small>
                    {[c.town, c.counties?.name].filter(Boolean).join(", ")} ·{" "}
                    {new Date(c.created_at).toLocaleDateString("en-GB", {
                      day: "numeric",
                      month: "short",
                      year: "numeric",
                      timeZone: "Africa/Nairobi",
                    })}
                  </small>
                  {gaps(c).length > 0 && (
                    <small className="bulk-gap">
                      Missing: {gaps(c).join(", ")}
                    </small>
                  )}
                </span>
              </summary>
              <div className="approval-body">
                {c.rejection_reason && <p>Rejected: {c.rejection_reason}</p>}
                <p>
                  <b>{c.summary}</b>
                </p>
                {(c.description || "").split(/\n{2,}/).map((x, i) => (
                  <p key={i}>{x}</p>
                ))}
                {c.campsite_categories?.length > 0 && (
                  <p>
                    Styles:{" "}
                    {c.campsite_categories
                      .map((x) => x.camping_categories?.name)
                      .filter(Boolean)
                      .join(", ")}
                  </p>
                )}
                <p className="approval-links">
                  {c.phone && (
                    <a href={"tel:" + c.phone}>
                      <Phone size={15} aria-hidden="true" /> {c.phone}
                    </a>
                  )}
                  {[
                    ...new Set(
                      [
                        c.public_email,
                        [c.campsite_private].flat()[0]?.contact_email,
                      ].filter(Boolean),
                    ),
                  ].map((mail) => (
                    <a key={mail} href={"mailto:" + mail}>
                      <Mail size={15} aria-hidden="true" /> {mail}
                    </a>
                  ))}
                  {/^https?:\/\//.test(c.website || "") && (
                    <a href={c.website} target="_blank" rel="noreferrer">
                      <ExternalLink size={15} aria-hidden="true" /> Website
                    </a>
                  )}
                  {c.lat && c.lng && (
                    <a
                      target="_blank"
                      rel="noreferrer"
                      href={
                        "https://www.google.com/maps/search/?api=1&query=" +
                        c.lat +
                        "," +
                        c.lng
                      }
                    >
                      <ExternalLink size={15} aria-hidden="true" /> Check the
                      map pin
                    </a>
                  )}
                </p>
              </div>
            </details>
            <span className="bulk-acts">
              <button onClick={() => approve([c.id])}>Publish</button>
              <button onClick={() => start(c)}>Edit</button>
              {view !== "rejected" && (
                <button onClick={() => reject([c.id])}>Reject</button>
              )}
              <button data-danger="" onClick={() => remove([c.id])}>
                Delete
              </button>
            </span>
          </article>
        ))}
        {!list.length && (
          <p>{q ? "No camps match your search." : "Nothing here."}</p>
        )}
        {list.length > limit && (
          <button onClick={() => more(limit + 30)}>Show more</button>
        )}
      </fieldset>
    </div>
  );
}
