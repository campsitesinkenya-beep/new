"use client";
import { useEffect, useState } from "react";
import { db, read, today } from "../lib/data";
import { videoId } from "../lib/members";
export function Media({ id }) {
  const [benefits, set] = useState(null),
    [videos, list] = useState([]),
    [message, say] = useState(""),
    [v, reload] = useState(0);
  useEffect(() => {
    let active = true;
    Promise.all([
      read(db.rpc("ck_benefits", { camp: id })),
      read(db.from("ck_videos").select("video_id").eq("campsite_id", id)),
    ])
      .then(([b, r]) => {
        if (active) {
          set(b);
          list(r);
        }
      })
      .catch((e) => {
        if (active) say(e.message);
      });
    return () => {
      active = false;
    };
  }, [id, v]);
  async function save(q) {
    try {
      await read(q);
      say("Saved.");
      reload((n) => n + 1);
    } catch (e) {
      say(e.message);
    }
  }
  return (
    <section className="panel">
      <p role="status">{message}</p>
      {benefits && (
        <>
          <h3>
            {benefits.slot
              ? "Founding member #" + benefits.slot
              : benefits.plan.toUpperCase()}{" "}
            · {benefits.photos} photos · {benefits.videos} videos
          </h3>
          {benefits.expires && <p>Access ends {benefits.expires}</p>}
          {videos.map((r) => (
            <p key={r.video_id}>
              <a href={"https://youtu.be/" + r.video_id}>
                YouTube · {r.video_id}
              </a>{" "}
              <button
                onClick={() =>
                  save(
                    db
                      .from("ck_videos")
                      .delete()
                      .eq("campsite_id", id)
                      .eq("video_id", r.video_id),
                  )
                }
              >
                Remove
              </button>
            </p>
          ))}
          {benefits.videos > videos.length && (
            <form
              className="fields"
              onSubmit={(e) => {
                e.preventDefault();
                const code = videoId(e.currentTarget.video.value);
                if (!code)
                  return say("That does not look like a YouTube link.");
                save(
                  db
                    .from("ck_videos")
                    .insert({ campsite_id: id, video_id: code }),
                );
                e.currentTarget.reset();
              }}
            >
              <label>
                YouTube video link
                <input
                  name="video"
                  type="url"
                  required
                  placeholder="https://youtu.be/…"
                />
              </label>
              <button>Add video</button>
            </form>
          )}
        </>
      )}
    </section>
  );
}
export function Plans() {
  const [plans, set] = useState([]),
    [camps, list] = useState([]),
    [message, say] = useState(""),
    [slots, count] = useState(null);
  useEffect(() => {
    Promise.all([
      read(db.from("ck_plans").select("*").order("photos")),
      read(db.from("campsites").select("id,name").order("name")),
      read(db.rpc("ck_slots")),
    ])
      .then(([p, c, n]) => {
        set(p);
        list(c);
        count(n);
      })
      .catch((e) => say(e.message));
  }, []);
  return (
    <section className="panel">
      <h2>Listing memberships</h2>
      <p>
        {slots} founding slots left out of 15. Founding and Lifetime cost KSh
        499 once.
      </p>
      {plans.map((p) => (
        <p key={p.code}>
          <b>{p.code.toUpperCase()}</b> · {p.photos} photos · {p.videos} videos{" "}
          {p.monthly &&
            " · Private only · KSh " +
              p.monthly +
              " monthly or " +
              p.annual +
              " annually"}
        </p>
      ))}
      <h3>Grant a private plan or trial</h3>
      <p>
        These grants do not charge hosts. Free access resumes on expiry.
        Lifetime access cannot be overwritten.
      </p>
      <form
        className="fields"
        onSubmit={async (e) => {
          e.preventDefault();
          try {
            await read(
              db.rpc(
                "ck_grant_plan",
                Object.fromEntries(new FormData(e.currentTarget)),
              ),
            );
            say("Access updated.");
          } catch (err) {
            say(err.message);
          }
        }}
      >
        <label>
          Campsite
          <select name="camp" required>
            {camps.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </label>
        <label>
          Plan
          <select name="tier">
            <option value="standard">Standard</option>
            <option value="premium">Premium</option>
          </select>
        </label>
        <label>
          End date
          <input min={today()} type="date" name="until_day" required />
        </label>
        <button>Grant access</button>
      </form>
      <p role="status">{message}</p>
    </section>
  );
}
