"use client";
import { useEffect, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { ArrowRight, Heart, History, X } from "lucide-react";
import { account, withAccount } from "../lib/session";
import { picture, TILE } from "../lib/pictures";
import Campfire from "./campfire";
import { add, load, parse, RECENT, SAVED, store, watch } from "../lib/device";

const snap = (key) => () => {
  try {
    return localStorage.getItem(key) || "[]";
  } catch {
    return "[]";
  }
};
export const useList = (key) =>
  parse(useSyncExternalStore(watch, snap(key), () => "[]"));

// One shared copy of the signed-in user's saves for every heart on the page.
let state = { user: null, ids: null },
  started = false;
const listeners = new Set();
const update = (next) => {
  state = { ...state, ...next };
  listeners.forEach((fn) => fn());
};
// Moves camps saved before sign-in into the account, once at a time.
let moving;
export const syncSaved = (user) =>
  (moving ??= move(user).finally(() => (moving = null)));
async function move(user) {
  const local = load(SAVED);
  if (local.length) {
    const { db } = await account();
    const { error } = await db.from("favourites").upsert(
      local.map((c) => ({ user_id: user.id, campsite_id: c.id })),
      { onConflict: "user_id,campsite_id", ignoreDuplicates: true },
    );
    if (!error) store(SAVED, []);
  }
}
async function loadSaves(user) {
  await syncSaved(user);
  const { db } = await account();
  const { data } = await db
    .from("favourites")
    .select("campsite_id")
    .eq("user_id", user.id);
  update({ user, ids: new Set((data || []).map((x) => x.campsite_id)) });
}
function start() {
  if (started) return;
  started = true;
  withAccount((db) => {
    db.auth.onAuthStateChange((_, session) => {
      const user = session?.user || null;
      if (user?.id === state.user?.id) return;
      update({ user, ids: null });
      // Supabase asks for other calls to wait until this callback returns.
      if (user) setTimeout(() => loadSaves(user), 0);
    });
  });
}
const subscribe = (fn) => {
  start();
  listeners.add(fn);
  return () => listeners.delete(fn);
};

export function SaveCamp({ camp }) {
  const account = useSyncExternalStore(
      subscribe,
      () => state,
      () => state,
    ),
    local = useList(SAVED),
    [note, say] = useState("");
  const saved = account.user
    ? Boolean(account.ids?.has(camp.id))
    : local.some((x) => x.id === camp.id);
  useEffect(() => {
    if (!note) return;
    const timer = setTimeout(() => say(""), 4500);
    return () => clearTimeout(timer);
  }, [note]);
  async function toggle() {
    const { user } = account;
    if (!user) {
      store(
        SAVED,
        saved ? local.filter((x) => x.id !== camp.id) : add(local, camp, 100),
      );
      return say(saved ? "" : "device");
    }
    const pair = { user_id: user.id, campsite_id: camp.id };
    const { db } = await account();
    const { error } = await (saved
      ? db.from("favourites").delete().match(pair)
      : db.from("favourites").insert(pair));
    if (error) return say("error");
    const ids = new Set(account.ids);
    if (saved) ids.delete(camp.id);
    else ids.add(camp.id);
    update({ ids });
  }
  return (
    <>
      <button
        type="button"
        className="heart"
        aria-label={(saved ? "Remove " : "Save ") + camp.name}
        aria-pressed={saved}
        onClick={toggle}
      >
        <Heart size={19} fill={saved ? "#ce542a" : "none"} />
      </button>
      {note && (
        <div className="save-toast" role="status">
          {note === "error" ? (
            "We couldn’t save that. Try again."
          ) : (
            <>
              Saved on this device. <Link href="/saved">See your list</Link>
            </>
          )}
        </div>
      )}
    </>
  );
}

export function RecordView({ camp }) {
  const raw = JSON.stringify(camp);
  useEffect(() => {
    store(RECENT, add(load(RECENT), JSON.parse(raw), 12));
  }, [raw]);
  return null;
}

function Strip({ items, remove }) {
  return (
    <ul className="device-strip">
      {items.map((c) => (
        <li key={c.id}>
          <Link prefetch={false} href={"/campsites/" + c.slug}>
            <img
              {...picture(c.art, TILE)}
              alt=""
              width="640"
              height="424"
              loading="lazy"
            />
            <span>
              <b>{c.name}</b>
              <small>{c.place}</small>
            </span>
          </Link>
          {remove && (
            <button
              type="button"
              aria-label={"Remove " + c.name}
              onClick={() => remove(c.id)}
            >
              <X size={16} aria-hidden="true" />
            </button>
          )}
        </li>
      ))}
    </ul>
  );
}
// Shown only to people who have looked at camps before.
export function PickUp({ without }) {
  const recent = useList(RECENT).filter((c) => c.id !== without);
  const saved = useList(SAVED);
  if (!recent.length) return null;
  return (
    <section className="pick-up">
      <div className="home-heading">
        <div>
          <h2>{without ? "Recently viewed" : "Pick up where you left off"}</h2>
        </div>
        {saved.length > 0 ? (
          <Link prefetch={false} href="/saved">
            <Heart size={16} aria-hidden="true" /> {saved.length} saved
          </Link>
        ) : (
          <button
            type="button"
            className="text-button"
            onClick={() => store(RECENT, [])}
          >
            <History size={16} aria-hidden="true" /> Clear
          </button>
        )}
      </div>
      <Strip items={recent.slice(0, 4)} />
    </section>
  );
}
export function DeviceSaves() {
  const saved = useList(SAVED);
  return (
    <div className="device-saves">
      {saved.length ? (
        <>
          <p className="guide-lede">
            Saved on this device. Sign in to see them on all your devices.
          </p>
          <p>
            <Link className="btn" href="/login">
              Keep my list <ArrowRight size={17} aria-hidden="true" />
            </Link>
          </p>
          <Strip
            items={saved}
            remove={(id) =>
              store(
                SAVED,
                saved.filter((x) => x.id !== id),
              )
            }
          />
        </>
      ) : (
        <>
          <Campfire size={110} />
          <p className="guide-lede">
            Tap the heart on any camp to save it. You do not need an account.
          </p>
          <p>
            <Link className="btn" href="/campsites">
              Find camps <ArrowRight size={17} aria-hidden="true" />
            </Link>{" "}
            <Link href="/login">Sign in to see saved camps</Link>
          </p>
        </>
      )}
    </div>
  );
}
