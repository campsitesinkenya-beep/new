"use client";
import { useEffect, useState } from "react";
import { db, read } from "../lib/data";
import { matchPhotos } from "../lib/bulk";
import { photo } from "../lib/upload";

// Adds many camp photos at once. Files are matched to camps by file name.
export default function PhotoBatch({ user, camps, photos, done }) {
  const [files, set] = useState([]),
    [first, cover] = useState(true),
    [msg, say] = useState(""),
    [busy, wait] = useState(false);
  useEffect(
    () => () => files.forEach((x) => URL.revokeObjectURL(x.preview)),
    [files],
  );
  const choose = (list) => {
    const chosen = [...list];
    const found = matchPhotos(
      chosen.map((f) => f.name),
      camps,
    );
    set(
      chosen.map((file, i) => ({
        file,
        camp: found[i]?.id || "",
        preview: URL.createObjectURL(file),
      })),
    );
    say("");
  };
  const ready = files.filter((x) => x.camp);
  async function send(e) {
    e.preventDefault();
    if (busy || !ready.length) return;
    wait(true);
    const bad = [];
    let good = 0;
    for (const [i, { file, camp }] of ready.entries()) {
      say("Adding photo " + (i + 1) + " of " + ready.length + "…");
      let url;
      try {
        url = await photo(file, user.id);
        const old = photos.filter((p) => p.campsite_id === camp);
        await read(
          db.from("campsite_images").insert({
            campsite_id: camp,
            url,
            alt: camps.find((c) => c.id === camp).name,
            // The lowest number is the cover.
            sort: old.length
              ? first
                ? Math.min(...old.map((p) => p.sort)) - 1
                : Math.max(...old.map((p) => p.sort)) + 1
              : 0,
            uploaded_by: user.id,
          }),
        );
        good++;
      } catch (err) {
        if (url)
          await db.storage
            .from("photos")
            .remove([user.id + "/" + url.split("/").pop()]);
        bad.push(file.name + ": " + err.message);
      }
    }
    wait(false);
    set(files.filter((x) => bad.some((b) => b.startsWith(x.file.name + ":"))));
    say(
      good +
        (good === 1 ? " photo" : " photos") +
        " added." +
        (bad.length ? " Not added: " + bad.slice(0, 5).join("; ") : ""),
    );
    if (good) done();
  }
  return (
    <details className="photo-batch">
      <summary>Add many photos at once</summary>
      <p>
        Name each file like the camp’s web address. For example{" "}
        <b>jangwani-camp-sagana.jpg</b> goes to Jangwani Camp Sagana. You can
        change the match below.
      </p>
      <form onSubmit={send}>
        <input
          type="file"
          multiple
          accept="image/webp,image/jpeg,image/png"
          aria-label="Choose photos"
          disabled={busy}
          onChange={(e) => choose(e.target.files)}
        />
        {files.length > 0 && (
          <>
            <p>
              {ready.length} of {files.length} photos have a camp.
            </p>
            <div className="photo-match">
              {files.map((x, i) => (
                <label key={x.preview}>
                  <img src={x.preview} alt="" loading="lazy" />
                  <small>{x.file.name}</small>
                  <select
                    value={x.camp}
                    disabled={busy}
                    onChange={(e) =>
                      set(
                        files.map((y, n) =>
                          n === i ? { ...y, camp: e.target.value } : y,
                        ),
                      )
                    }
                  >
                    <option value="">Do not use</option>
                    {camps.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </label>
              ))}
            </div>
            <label className="bulk-tick">
              <input
                type="checkbox"
                checked={first}
                onChange={(e) => cover(e.target.checked)}
              />
              <span>Make these the cover photos</span>
            </label>
            <label className="bulk-tick">
              <input type="checkbox" required />
              <span>
                We took these photos, or the owner told us we can use them
              </span>
            </label>
            <button className="primary" disabled={busy || !ready.length}>
              Add {ready.length} {ready.length === 1 ? "photo" : "photos"}
            </button>
          </>
        )}
        <p role="status">{msg}</p>
      </form>
    </details>
  );
}
