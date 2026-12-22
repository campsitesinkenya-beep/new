"use client";
import { useEffect, useState } from "react";
import { Check, FileText, Mail, MessageCircle, Phone, X } from "lucide-react";
import { db, read } from "../lib/data";
import { inBulk, report } from "../lib/bulk";
import { askCamp, checks, proofPath, sameCamp } from "../lib/claims";
import { BulkBar, Tick, usePicked } from "./bulk";

const views = {
  pending: "Waiting",
  approved: "Approved",
  rejected: "Turned down",
};
async function load() {
  const rows = await read(
    db
      .from("listing_claims")
      .select(
        "*,campsites(id,name,slug,town,status,phone,whatsapp,public_email,website,owner_id,campsite_private(contact_email)),profiles!listing_claims_user_id_fkey(display_name,suspended)",
      )
      .order("created_at", { ascending: false })
      .limit(1000),
  );
  const people = [...new Set(rows.map((r) => r.user_id))];
  const { done } = await inBulk(
    people,
    (ids) =>
      read(
        db.from("profile_private").select("user_id,email").in("user_id", ids),
      ),
    100,
  );
  return rows.map((r) => {
    const camp = r.campsites && {
      ...r.campsites,
      contact_email: [r.campsites.campsite_private].flat()[0]?.contact_email,
    };
    const email = done.find((p) => p.user_id === r.user_id)?.email;
    return { ...r, camp, email, tests: checks(r, camp, email) };
  });
}
const decide = (id, approve, note) =>
  read(db.rpc("decide_claim", { claim: id, approve, note: note || null }));

export default function Claims({ q = "", count }) {
  const [rows, set] = useState(null),
    [view, show] = useState("pending"),
    [msg, say] = useState(""),
    [busy, wait] = useState(false);
  const refresh = async () => {
    const next = await load();
    set(next);
    count?.(next.filter((r) => r.status === "pending").length);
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
    (r) =>
      r.status === view &&
      [r.camp?.name, r.role_at_camp, r.phone, r.email]
        .join(" ")
        .toLowerCase()
        .includes(q.trim().toLowerCase()),
  );
  const pick = usePicked(view === "pending" ? list.map((r) => r.id) : []);
  const nameOf = (id) => rows.find((r) => r.id === id)?.camp?.name || "A camp";
  async function run(job) {
    if (busy) return;
    wait(true);
    say("Saving…");
    try {
      const said = await job();
      pick.none();
      await refresh();
      say(said);
    } catch (e) {
      say(e.message);
    } finally {
      wait(false);
    }
  }
  const each = (ids, job) => inBulk(ids, ([id]) => job(id).then(() => [id]), 1);
  function approve(ids) {
    const chosen = rows.filter((r) => ids.includes(r.id));
    if (sameCamp(chosen))
      return alert(
        "Some of these are for the same camp. A camp has one owner, so choose one of them.",
      );
    const weak = chosen.filter((r) => !r.tests.some((t) => t.strong)).length;
    const others = rows.filter(
      (r) =>
        r.status === "pending" &&
        !ids.includes(r.id) &&
        chosen.some((c) => c.campsite_id === r.campsite_id),
    );
    if (
      !confirm(
        (chosen.length === 1
          ? "Give " +
            chosen[0].role_at_camp +
            " full control of " +
            nameOf(chosen[0].id) +
            "?"
          : "Give " + chosen.length + " people full control of their camps?") +
          " They can change the details, photos and prices, and see booking requests." +
          (weak
            ? "\n\nWe have no strong proof for " +
              (chosen.length === 1 ? "this person" : weak + " of them") +
              ". Did you ask the camp first?"
            : "") +
          (others.length
            ? "\n\n" +
              others.length +
              (others.length === 1
                ? " other person asked for the same camp and will be turned down."
                : " other people asked for the same camps and will be turned down.")
            : ""),
      )
    )
      return;
    run(async () => {
      const result = await each(ids, (id) => decide(id, true));
      const given = chosen
        .filter((c) => result.done.includes(c.id))
        .map((c) => c.campsite_id);
      await each(
        others.filter((o) => given.includes(o.campsite_id)).map((o) => o.id),
        (id) => decide(id, false, "Someone else was approved for this camp."),
      );
      return report(result, "approved", nameOf);
    });
  }
  function reject(ids) {
    const why = prompt(
      "Why? The person sees this, so they can send better proof. You can leave it empty.",
      "",
    );
    if (why === null) return;
    run(async () =>
      report(
        await each(ids, (id) => decide(id, false, why.trim().slice(0, 500))),
        "turned down",
        nameOf,
      ),
    );
  }
  const takeBack = (r) =>
    confirm(
      "Take " +
        r.camp.name +
        " back from " +
        r.role_at_camp +
        "? The page stays on the site, but they can no longer change it.",
    ) &&
    run(async () => {
      await read(
        db
          .from("campsites")
          .update({ owner_id: null })
          .eq("id", r.campsite_id)
          .eq("owner_id", r.user_id)
          .select("id")
          .single(),
      );
      return r.camp.name + " has no owner now.";
    });
  async function openProof(r) {
    const path = proofPath(r);
    if (!path) return say("The file does not match this account.");
    const { data, error } = await db.storage.from("documents").download(path);
    if (error) return say(error.message);
    const link = document.createElement("a");
    link.href = URL.createObjectURL(data);
    link.download =
      "proof-" +
      (r.camp?.slug || r.id) +
      (path.endsWith(".pdf") ? ".pdf" : ".webp");
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 30000);
  }
  if (!rows) return <p role="status">{msg || "Loading requests…"}</p>;
  return (
    <div className="management">
      <p>
        People who say they run a camp. When you approve one, they get full
        control of that camp’s page.
      </p>
      <div className="switches">
        {Object.entries(views).map(([key, name]) => (
          <button
            key={key}
            aria-pressed={view === key}
            onClick={() => show(key)}
          >
            {name} · {rows.filter((r) => r.status === key).length}
          </button>
        ))}
      </div>
      <fieldset disabled={busy}>
        <p role="status">{msg}</p>
        {view === "pending" && (
          <BulkBar
            pick={pick}
            shown={list.map((r) => r.id)}
            total={list.length}
            actions={[
              ["Approve", approve],
              ["Turn down", reject, true],
            ]}
            busy={busy}
          />
        )}
        {list.map((r) => {
          const ask = r.camp && askCamp(r, r.camp);
          const isOwner = r.camp?.owner_id === r.user_id;
          const same = rows.filter(
            (x) =>
              x.status === "pending" &&
              x.id !== r.id &&
              x.campsite_id === r.campsite_id,
          ).length;
          return (
            <article className="entry claim-row" key={r.id}>
              {view === "pending" && (
                <Tick pick={pick} id={r.id} name={r.camp?.name || "request"} />
              )}
              <div>
                <h3>
                  {r.camp ? (
                    <a
                      href={"/campsites/" + r.camp.slug}
                      target="_blank"
                      rel="noreferrer"
                    >
                      {r.camp.name}
                    </a>
                  ) : (
                    "Camp was removed"
                  )}
                </h3>
                <p>
                  <b>{r.role_at_camp}</b> ·{" "}
                  {new Date(r.created_at).toLocaleDateString("en-GB", {
                    day: "numeric",
                    month: "short",
                    year: "numeric",
                    timeZone: "Africa/Nairobi",
                  })}
                  {r.profiles?.suspended && " · This account is suspended"}
                </p>
                <p className="claim-words">{r.evidence}</p>
                {view === "pending" && (
                  <>
                    {same > 0 && (
                      <p className="bulk-gap">
                        {same === 1
                          ? "1 other person is"
                          : same + " other people are"}{" "}
                        asking for this camp too.
                      </p>
                    )}
                    <ul className="claim-tests">
                      {r.tests.map((t) => (
                        <li key={t.text} data-ok={t.ok ? "" : undefined}>
                          {t.ok ? (
                            <Check size={16} aria-label="Yes" />
                          ) : (
                            <X size={16} aria-label="No" />
                          )}
                          {t.text}
                        </li>
                      ))}
                    </ul>
                  </>
                )}
                {r.admin_note && <p>Your note: {r.admin_note}</p>}
                {view === "approved" && (
                  <p>
                    {isOwner
                      ? "Manages this camp now."
                      : "No longer the owner."}
                  </p>
                )}
                <p className="approval-links">
                  <a href={"tel:" + r.phone}>
                    <Phone size={15} aria-hidden="true" /> {r.phone}
                  </a>
                  {r.email && (
                    <a href={"mailto:" + r.email}>
                      <Mail size={15} aria-hidden="true" /> {r.email}
                    </a>
                  )}
                  {proofPath(r) && (
                    <button type="button" onClick={() => openProof(r)}>
                      <FileText size={15} aria-hidden="true" /> Open the proof
                    </button>
                  )}
                </p>
                {view === "pending" && (
                  <span className="bulk-acts">
                    {ask && (
                      <a
                        className="claim-ask"
                        href={ask}
                        target="_blank"
                        rel="noreferrer"
                      >
                        <MessageCircle size={16} aria-hidden="true" /> Ask the
                        camp on WhatsApp
                      </a>
                    )}
                    <button className="primary" onClick={() => approve([r.id])}>
                      Approve
                    </button>
                    <button data-danger="" onClick={() => reject([r.id])}>
                      Turn down
                    </button>
                  </span>
                )}
                {view === "approved" && isOwner && (
                  <button data-danger="" onClick={() => takeBack(r)}>
                    Take the camp back
                  </button>
                )}
              </div>
            </article>
          );
        })}
        {!list.length && (
          <p>{q ? "No requests match your search." : "Nothing here."}</p>
        )}
      </fieldset>
    </div>
  );
}
