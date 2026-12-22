"use client";
import { endpoint } from "../lib/public-config";
import { Plans } from "./members";
import Editorial from "./editorial";
import LinkAudit from "./link-audit";
import SearchConsole from "./search-console";
import { useEffect, useState } from "react";
import { report } from "../lib/bulk";
import PhotoBatch from "./photo-batch";
import { BulkBar, deleteMany, sureToDelete, Tick, usePicked } from "./bulk";
import { canPick, deletable, sure, tools } from "./bulk-tools";
import { db, read } from "../lib/data";
import Insights from "./insights";
import { channel } from "../lib/directory";
import { prepare, slugify } from "../lib/imports";
export const schema = {
  Campsites: [
    "campsites",
    "name slug status county_id constituency_id town address lat lng phone whatsapp public_email website summary description price_from price_unit directions rules cancellation_policy seo_title seo_description",
  ],
  Prices: [
    "campsite_prices",
    "campsite_id label amount audience guest unit notes",
  ],
  Photos: ["campsite_images", "campsite_id alt credit sort is_area_photo"],
  Destinations: [
    "destinations",
    "name slug kind county_id lat lng intro published",
  ],
  "Camping types": [
    "camping_categories",
    "name slug intro sort seo_title seo_description published",
  ],
  Amenities: ["amenities", "name slug intro published"],
  Activities: ["activities", "name slug intro published"],
  Counties: ["counties", "name slug region intro seo_title seo_description"],
  Constituencies: ["constituencies", "id county_id name slug"],

  Guides: [
    "articles",
    "title slug status excerpt body seo_title seo_description",
  ],
  FAQs: ["faqs", "question answer topic sort published"],
  "Group links": ["group_links", "label url sort published"],
  Settings: ["site_settings", ""],
  Reviews: ["reviews", ""],
  Verification: ["verification_requests", ""],
  Claims: ["listing_claims", ""],
  Users: ["profiles", ""],
  Analytics: ["analytics_events", ""],
  Import: ["campsites", ""],
};
const settings = {
  home: "headline highlight subheading host_title host_text banner_url show_categories show_guides show_host",
  features: "newsletter",
  contact: "email phone address whatsapp",
};
const selects = {
  county_id: "counties",
  constituency_id: "constituencies",

  campsite_id: "campsites",
  accommodation_type_id: "accommodation_types",
};
const choices = {
  guest: ["any", "adult", "child"],
  audience: ["any", "resident", "non_resident"],
  unit: ["person", "tent", "night", "vehicle", "group"],
  kind: [
    "area",
    "town",
    "park",
    "reserve",
    "lake",
    "mountain",
    "beach",
    "forest",
  ],
  topic: ["Campers", "Owners"],
};
const heading = (x) =>
  x.name ||
  x.question ||
  x.title ||
  x.label ||
  x.alt ||
  x.display_name ||
  x.key ||
  x.campsites?.name ||
  x.id;
async function all(table, fields = "*") {
  const rows = [];
  for (let i = 0; ; i += 500) {
    const batch = await read(
      db
        .from(table)
        .select(fields)
        .order(
          table === "site_settings"
            ? "key"
            : table === "user_roles"
              ? "user_id"
              : "id",
        )
        .range(i, i + 499),
    );
    rows.push(...batch);
    if (batch.length < 500) return rows;
  }
}
export async function load(section) {
  const [table, fields] = schema[section];
  const refs = Object.values(selects).filter((t) =>
    fields.includes(Object.keys(selects).find((k) => selects[k] === t)),
  );
  if (section === "Users") refs.push("user_roles");
  if (section === "Campsites") refs.push("activities", "amenities");
  const [rows, ...lists] = await Promise.all([
    all(
      table,
      section === "Reviews"
        ? "*,campsites(name),review_images(id,url)"
        : ["Claims", "Verification"].includes(section)
          ? "*,campsites(name)"
          : section === "Import"
            ? "name,google_place_id,lat,lng"
            : section === "Users"
              ? "id,display_name,username,suspended"
              : "*",
    ),
    ...refs.map((t) =>
      all(
        t,
        t === "user_roles"
          ? "user_id,role"
          : t === "campsites"
            ? "id,name,slug"
            : t === "constituencies"
              ? "id,name,county_id"
              : "id,name",
      ),
    ),
  ]);
  return {
    rows,
    ...Object.fromEntries(
      refs.map((t, i) => [
        t,
        lists[i].sort((a, b) => String(a.name).localeCompare(String(b.name))),
      ]),
    ),
  };
}
export default function Admin({ user, search }) {
  const [section, choose] = useState("Campsites");
  return (
    <div className="management">
      <div className="switches">
        {[
          ...Object.keys(schema),
          "Memberships",
          "SEO & content",
          "Google indexing",
          "Internal linking",
        ].map((k) => (
          <button
            key={k}
            aria-pressed={section === k}
            onClick={() => choose(k)}
          >
            {k}
          </button>
        ))}
      </div>
      {section === "Group links" && (
        <p>
          Use an HTTPS group or channel link for Facebook, Telegram, WhatsApp,
          Discord or Substack. Only published links appear on the homepage.
        </p>
      )}
      {section === "Memberships" ? (
        <Plans />
      ) : section === "SEO & content" ? (
        <Editorial />
      ) : section === "Internal linking" ? (
        <LinkAudit />
      ) : section === "Google indexing" ? (
        <SearchConsole />
      ) : section === "Analytics" ? (
        <Insights />
      ) : (
        <Manager key={section} section={section} user={user} search={search} />
      )}
    </div>
  );
}
function Manager({ section, user, search }) {
  const [table, fields] = schema[section],
    [data, set] = useState(null),
    [row, edit] = useState(null),
    [message, say] = useState(""),
    [busy, wait] = useState(false),
    [limit, more] = useState(30);
  useEffect(() => {
    let active = true;
    load(section)
      .then((d) => {
        if (active) set(d);
      })
      .catch((e) => say(e.message));
    return () => {
      active = false;
    };
  }, [section]);
  const rows = (data?.rows || [])
    .filter((r) =>
      [
        heading(r),
        r.town,
        r.username,
        r.status,
        r.slug,
        r.key,
        data?.campsites?.find((c) => c.id === r.campsite_id)?.name,
      ]
        .join(" ")
        .toLowerCase()
        .includes(search.toLowerCase()),
    )
    .sort((a, b) => String(heading(a)).localeCompare(String(heading(b))));
  const open = rows.filter((r) => canPick(section, r, user, data));
  const pick = usePicked(open.map((r) => r.id));
  async function run(job) {
    if (busy) return;
    wait(true);
    say("");
    try {
      const said = await job();
      edit(null);
      say(typeof said === "string" ? said : "Saved.");
      pick.none();
      set(await load(section));
    } catch (e) {
      say(e.message);
    } finally {
      wait(false);
    }
  }
  if (!data) return <p>{message || "Loading…"}</p>;
  const nameOf = (id) => heading(data.rows.find((r) => r.id === id) || { id });
  const actions = tools({ section, table, rows: data.rows, run, nameOf });
  return (
    <fieldset disabled={busy}>
      <p role="status">{busy ? "Saving…" : message}</p>
      {section === "Import" ? (
        <Importer existing={data.rows} run={run} />
      ) : row ? (
        <Editor
          {...{ section, user, table, fields, data, row, run }}
          close={() => {
            edit(null);
            say("");
          }}
        />
      ) : (
        <>
          <div className="line">
            <h3>
              {section} · {rows.length}
            </h3>
            {fields && section !== "Counties" && (
              <button className="primary" onClick={() => edit({})}>
                + Add record
              </button>
            )}
          </div>
          {section === "Photos" && (
            <PhotoBatch
              user={user}
              camps={data.campsites}
              photos={data.rows}
              done={() => load(section).then(set)}
            />
          )}
          <BulkBar
            pick={pick}
            shown={rows
              .slice(0, limit)
              .filter((r) => open.includes(r))
              .map((r) => r.id)}
            total={open.length}
            actions={actions}
            busy={busy}
          />
          {rows.slice(0, limit).map((r) => {
            const role = data.user_roles?.find((x) => x.user_id === r.id)?.role;
            return (
              <div
                className={
                  section === "Campsites"
                    ? "entry camp-row"
                    : "entry" + (open.includes(r) ? " has-tick" : "")
                }
                key={r.key || r.id}
              >
                {open.includes(r) && (
                  <Tick pick={pick} id={r.id} name={heading(r)} />
                )}
                <div className="line">
                  <strong>
                    {heading(r)}
                    {section === "Campsites" && (
                      <small>
                        {[
                          r.town,
                          data.counties.find((c) => c.id === r.county_id)?.name,
                        ]
                          .filter(Boolean)
                          .join(", ")}
                      </small>
                    )}
                  </strong>
                  <small>
                    {r.status ||
                      (typeof r.published === "boolean" &&
                        (r.published ? "On the site" : "Hidden")) ||
                      r.town ||
                      r.key ||
                      r.username}
                  </small>
                </div>
                {section === "Group links" && (
                  <p>
                    {r.published ? "Published" : "Hidden"} · {r.url}
                  </p>
                )}
                {section === "Photos" && r.url && (
                  <img
                    loading="lazy"
                    decoding="async"
                    width="110"
                    alt={r.alt || ""}
                    src={r.url}
                  />
                )}
                {r.campsite_id && (
                  <p>
                    {data.campsites?.find((c) => c.id === r.campsite_id)?.name}{" "}
                    {r.currency} {r.amount}
                  </p>
                )}
                {section === "Reviews" ? (
                  <>
                    <p>
                      {r.rating}/5 · {r.body}
                    </p>
                    {r.review_images?.map((x) =>
                      x.url.startsWith(
                        endpoint + "/storage/v1/object/public/photos/",
                      ) ? (
                        <img
                          loading="lazy"
                          decoding="async"
                          width="160"
                          key={x.id}
                          src={x.url}
                          alt="Review attachment"
                        />
                      ) : null,
                    )}
                    {["approved", "rejected"]
                      .filter((status) => r.status !== status)
                      .map((status) => (
                        <button
                          key={status}
                          onClick={() =>
                            confirm("Set review to " + status + "?") &&
                            run(() =>
                              read(
                                db
                                  .from("reviews")
                                  .update({ status })
                                  .eq("id", r.id)
                                  .eq("updated_at", r.updated_at)
                                  .select()
                                  .single(),
                              ),
                            )
                          }
                        >
                          {status === "approved" ? "Approve" : "Reject"}
                        </button>
                      ))}
                    <button
                      data-danger=""
                      onClick={() =>
                        sureToDelete(1, "review") &&
                        run(async () =>
                          report(
                            await deleteMany(table, [r.id]),
                            "deleted",
                            nameOf,
                          ),
                        )
                      }
                    >
                      Delete
                    </button>
                  </>
                ) : ["Claims", "Verification"].includes(section) ? (
                  <>
                    <p>
                      {r.business_name || r.role_at_camp} ·{" "}
                      {r.registration_number || r.phone}
                    </p>
                    <p>{r.details || r.evidence}</p>
                    {section === "Verification" && r.document_path && (
                      <button
                        onClick={async () => {
                          if (!r.document_path.startsWith(r.user_id + "/"))
                            return alert(
                              "The file does not match this account.",
                            );
                          const { data, error } = await db.storage
                            .from("documents")
                            .download(r.document_path);
                          if (error) return alert(error.message);
                          const link = document.createElement("a");
                          link.href = URL.createObjectURL(data);
                          link.download =
                            "verification-" +
                            r.id +
                            (r.document_path.endsWith(".pdf")
                              ? ".pdf"
                              : ".webp");
                          link.click();
                          setTimeout(
                            () => URL.revokeObjectURL(link.href),
                            30000,
                          );
                        }}
                      >
                        Download private proof
                      </button>
                    )}
                    {/^https:\/\//.test(r.evidence_url) && (
                      <a href={r.evidence_url} target="_blank" rel="noreferrer">
                        View evidence
                      </a>
                    )}
                    {r.status === "pending" &&
                      [true, false].map((approve) => (
                        <button
                          key={String(approve)}
                          onClick={() =>
                            confirm(
                              section === "Verification"
                                ? "Confirm verification decision?"
                                : approve
                                  ? "Transfer listing ownership to this claimant?"
                                  : "Reject this claim?",
                            ) &&
                            run(() =>
                              read(
                                section === "Verification"
                                  ? db.rpc("decide_verification", {
                                      req: r.id,
                                      approve,
                                    })
                                  : db.rpc("decide_claim", {
                                      claim: r.id,
                                      approve,
                                    }),
                              ),
                            )
                          }
                        >
                          {approve ? "Approve" : "Reject"}
                        </button>
                      ))}
                  </>
                ) : section === "Users" ? (
                  <>
                    <span>{role}</span>
                    {r.id !== user.id && (
                      <>
                        <button
                          onClick={() =>
                            confirm("Change account access?") &&
                            run(() =>
                              read(
                                db.rpc("set_user_suspended", {
                                  uid: r.id,
                                  value: !r.suspended,
                                }),
                              ),
                            )
                          }
                        >
                          {r.suspended ? "Restore" : "Suspend"}
                        </button>
                        {["owner", "camper"].includes(role) && (
                          <button
                            onClick={() =>
                              confirm("Change account role?") &&
                              run(() =>
                                read(
                                  db.rpc("set_user_role", {
                                    uid: r.id,
                                    new_role:
                                      role === "owner" ? "camper" : "owner",
                                  }),
                                ),
                              )
                            }
                          >
                            Make {role === "owner" ? "camper" : "owner"}
                          </button>
                        )}
                      </>
                    )}
                  </>
                ) : (
                  <>
                    <button
                      onClick={() => {
                        say("");
                        edit(r);
                      }}
                    >
                      Edit
                    </button>
                    {deletable[section] && (
                      <button
                        data-danger=""
                        onClick={() =>
                          sure(section, 1) &&
                          run(async () =>
                            report(
                              await deleteMany(table, [r.id]),
                              "deleted",
                              nameOf,
                            ),
                          )
                        }
                      >
                        Delete
                      </button>
                    )}
                  </>
                )}
              </div>
            );
          })}
          {rows.length > limit && (
            <button onClick={() => more(limit + 30)}>Show more</button>
          )}
        </>
      )}
    </fieldset>
  );
}
export function Editor({
  section,
  user,
  table,
  fields,
  data,
  row,
  run,
  close,
}) {
  const isSetting = section === "Settings",
    values = isSetting ? row.value : row;
  const [v, change] = useState(values);
  const names = (isSetting ? settings[row.key] : fields).split(" ");
  const opts = {
    ...choices,
    status:
      section === "Guides"
        ? ["draft", "published", "archived"]
        : [
            "draft",
            "pending",
            "published",
            "rejected",
            "suspended",
            "archived",
          ],
  };
  async function save(e) {
    e.preventDefault();
    const f = new FormData(e.currentTarget),
      payload = {};
    for (const k of names) {
      if (k === "id" && row.id) continue;
      const value = f.get(k);
      payload[k] =
        ["published", "is_area_photo", "newsletter", "tent_provided"].includes(
          k,
        ) || k.startsWith("show_")
          ? value === "on"
          : value === ""
            ? null
            : value;
    }
    if (section === "Group links" && !channel(payload.url))
      return alert(
        "Enter an HTTPS Facebook group, Telegram channel, WhatsApp group, Substack or Discord invitation URL.",
      );
    if (names.includes("slug") && !payload.slug)
      payload.slug = slugify(payload.name || payload.title);
    if (payload.status === "published" && row.status !== "published")
      payload.published_at = new Date().toISOString();
    if (
      payload.status &&
      payload.status !== row.status &&
      !confirm("Save as " + payload.status + "?")
    )
      return;
    run(async () => {
      if (isSetting)
        return read(
          db
            .from(table)
            .update({ value: { ...values, ...payload } })
            .eq("key", row.key)
            .eq("updated_at", row.updated_at)
            .select()
            .single(),
        );
      let path;
      if (section === "Photos" && !row.id) {
        const file = f.get("photo");
        if (file.type !== "image/webp" || file.size > 3145728)
          throw Error("Choose a WebP photo up to 3 MB.");
        path = user.id + "/" + crypto.randomUUID() + ".webp";
        await read(db.storage.from("photos").upload(path, file));
        payload.url = db.storage
          .from("photos")
          .getPublicUrl(path).data.publicUrl;
        payload.uploaded_by = user.id;
      }
      try {
        let req = row.id
          ? db.from(table).update(payload).eq("id", row.id)
          : db.from(table).insert(payload);
        if (row.updated_at) req = req.eq("updated_at", row.updated_at);
        await read(req.select().single());
      } catch (err) {
        if (path) await db.storage.from("photos").remove([path]);
        throw err;
      }
    });
  }
  return (
    <>
      <div className="line">
        <h3>
          {row.key || section} · {row.id || row.key ? "Edit" : "New"}
        </h3>
        <button onClick={close}>Back to list</button>
      </div>
      {section === "Guides" && (
        <p>
          Use [camping in Naivasha](/destinations/naivasha) to choose a link or
          [Naivasha]() to keep a paragraph free of automatic links. Only
          published directory and guide targets are linked.
        </p>
      )}
      <form onSubmit={save}>
        <div className="fields">
          {names.map((k) => {
            const ref = selects[k],
              bool =
                [
                  "published",
                  "is_area_photo",
                  "tent_provided",

                  "newsletter",
                ].includes(k) || k.startsWith("show_");
            const required =
              [
                "id",
                "name",
                "title",
                "label",
                "amount",
                "campsite_id",
                "alt",
                "body",
                "sort",
                "question",
                "answer",
                "headline",
                "highlight",
              ].includes(k) ||
              (section === "Constituencies" && k === "county_id") ||
              (section === "Destinations" && ["lat", "lng"].includes(k));
            return (
              <label key={k}>
                {k.replace(/_id$/, "").replaceAll("_", " ")}
                {ref ? (
                  <select
                    name={k}
                    required={required}
                    value={v[k] ?? ""}
                    onChange={(e) =>
                      change({
                        ...v,
                        [k]: e.target.value,
                        ...(k === "county_id" ? { constituency_id: null } : {}),
                      })
                    }
                  >
                    <option value="">Choose…</option>
                    {data[ref]
                      .filter(
                        (t) =>
                          !t.county_id ||
                          !v.county_id ||
                          t.county_id == v.county_id,
                      )

                      .map((t) => (
                        <option key={t.id} value={t.id}>
                          {t.name}
                        </option>
                      ))}
                  </select>
                ) : opts[k] ? (
                  <select name={k} defaultValue={values[k]}>
                    {opts[k].map((x) => (
                      <option key={x}>{x}</option>
                    ))}
                  </select>
                ) : bool ? (
                  <input
                    name={k}
                    type="checkbox"
                    defaultChecked={values[k] ?? k.startsWith("show_")}
                  />
                ) : [
                    "body",
                    "description",
                    "summary",
                    "intro",
                    "answer",
                    "excerpt",
                    "rules",
                    "directions",
                    "cancellation_policy",
                  ].includes(k) ? (
                  <textarea
                    name={k}
                    required={required}
                    rows={k === "body" ? 14 : 3}
                    defaultValue={values[k] || ""}
                  />
                ) : (
                  <input
                    name={k}
                    readOnly={k === "id" && !!row.id}
                    required={required}
                    defaultValue={values[k] ?? (k === "sort" ? 0 : "")}
                    type={
                      [
                        "sort",
                        "amount",
                        "id",
                        "lat",
                        "lng",
                        "price_from",
                      ].includes(k)
                        ? "number"
                        : k === "public_email"
                          ? "email"
                          : ["website", "banner_url", "url"].includes(k)
                            ? "url"
                            : "text"
                    }
                    step="any"
                  />
                )}
              </label>
            );
          })}
        </div>
        {section === "Photos" && !row.id && (
          <label>
            Authorised WebP photograph · 3 MB maximum
            <input required name="photo" type="file" accept="image/webp" />
          </label>
        )}
        <button className="primary">Save changes</button>
      </form>
      {section === "Campsites" && row.id && (
        <>
          <Relations
            id={row.id}
            items={data.amenities}
            kind="amenities"
            field="amenity_id"
          />
          <Relations
            id={row.id}
            items={data.activities}
            kind="activities"
            field="activity_id"
          />
        </>
      )}
    </>
  );
}
export function Relations({ id, items, kind, field }) {
  const [ids, set] = useState(null),
    [msg, say] = useState("");
  const table = "campsite_" + kind;
  useEffect(() => {
    read(db.from(table).select(field).eq("campsite_id", id))
      .then((r) => set(r.map((x) => x[field])))
      .catch((e) => say(e.message));
  }, [id, table, field]);
  return (
    <details>
      <summary>Manage {kind} · changes save immediately</summary>
      {msg}
      {ids &&
        items.map((x) => (
          <button
            key={x.id}
            aria-pressed={ids.includes(x.id)}
            onClick={async () => {
              const pair = { campsite_id: id, [field]: x.id },
                on = ids.includes(x.id);
              try {
                await read(
                  (on
                    ? db.from(table).delete().match(pair)
                    : db.from(table).insert(pair)
                  )
                    .select()
                    .single(),
                );
                set((old) =>
                  on ? old.filter((i) => i !== x.id) : [...old, x.id],
                );
                say("Saved");
              } catch (e) {
                say(e.message);
              }
            }}
          >
            {ids.includes(x.id) ? "✓ " : ""}
            {x.name}
          </button>
        ))}
    </details>
  );
}
function Importer({ existing, run }) {
  const [rows, set] = useState([]),
    [msg, say] = useState(""),
    [picked, pick] = useState([]);
  async function parse(file) {
    set([]);
    pick([]);
    say("Reading file…");
    try {
      if (!file || file.size > 25000000)
        throw Error("Select a file up to 25 MB.");
      let data;
      if (/\.json$/i.test(file.name)) data = JSON.parse(await file.text());
      else if (/\.xlsx$/i.test(file.name)) {
        const { readSheet } = await import("read-excel-file/browser");
        const [header, ...lines] = await readSheet(file);
        data = lines.map((line) =>
          Object.fromEntries(header.map((h, i) => [h, line[i]])),
        );
      } else {
        const papa = (await import("papaparse")).default;
        const result = papa.parse(await file.text(), {
          header: true,
          skipEmptyLines: true,
        });
        if (result.errors.length) throw Error(result.errors[0].message);
        data = result.data;
      }
      if (!Array.isArray(data) || data.length > 5000)
        throw Error("Provide up to 5,000 rows per file.");
      set(prepare(data, existing));
      say("");
    } catch (e) {
      say(e.message);
    }
  }
  const ready = rows.filter((x) => !x.reason);
  return (
    <>
      <p>
        Review candidates before saving drafts. Existing listings stay
        unchanged. Use name or title, place_id or placeId, latitude and
        longitude.
      </p>
      <input
        type="file"
        accept=".csv,.json,.xlsx"
        onChange={(e) => parse(e.target.files[0])}
      />
      <p>{msg}</p>
      {!!rows.length && (
        <>
          <h3>
            {ready.length} eligible · {rows.length - ready.length} skipped
          </h3>
          <button onClick={() => pick(picked.length ? [] : ready)}>
            {picked.length ? "Clear selection" : "Select eligible"}
          </button>
          <button
            className="primary"
            disabled={!picked.length}
            onClick={() =>
              confirm("Create " + picked.length + " unpublished drafts?") &&
              run(async () => {
                await read(
                  db.from("campsites").insert(
                    picked.map(({ row }) => ({
                      ...row,
                      slug: row.slug + "-" + crypto.randomUUID().slice(0, 8),
                    })),
                  ),
                );
                set([]);
                pick([]);
              })
            }
          >
            Create {picked.length} drafts
          </button>
          <div style={{ maxHeight: 440, overflow: "auto" }}>
            {rows.map((x, i) => (
              <label className="entry" key={i}>
                <input
                  type="checkbox"
                  checked={picked.includes(x)}
                  disabled={!!x.reason}
                  onChange={(e) =>
                    pick(
                      e.target.checked
                        ? [...picked, x]
                        : picked.filter((y) => y !== x),
                    )
                  }
                />{" "}
                {x.row.name} · {x.row.town || x.row.address} {x.reason}
              </label>
            ))}
          </div>
        </>
      )}
    </>
  );
}
