import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { cached, changed, cacheable, forget } from "../lib/server-cache.js";
import { picture, SIZES } from "../lib/pictures.js";

const url = "https://x.supabase.co/rest/v1/campsites?select=name";
const answer = (text) => () => Promise.resolve(new Response(text));

test("only public lookups are kept in memory", () => {
  assert.ok(cacheable(url, {}));
  assert.ok(!cacheable(url, { headers: { authorization: "Bearer me" } }));
  assert.ok(!cacheable(url, { method: "PATCH" }));
  const rpc = "https://x.supabase.co/rest/v1/rpc/";
  assert.ok(cacheable(rpc + "facet_counts", { method: "POST" }));
  assert.ok(!cacheable(rpc + "send_inquiry", { method: "POST" }));
  assert.ok(!cacheable(rpc + "shared_trip", { method: "POST" }));
  assert.ok(
    !cacheable("https://x.supabase.co/rest/v1/counties?select=id&limit=1", {}),
  );
});
test("an older answer is sent at once while a new one loads", async () => {
  forget();
  let time = 0;
  const now = () => time;
  const ask = (load) => cached(url, {}, load, now).then((r) => r.text());
  assert.equal(await ask(answer("one")), "one");
  assert.equal(await ask(answer("two")), "one");
  time = 61_000;
  assert.equal(await ask(answer("two")), "one");
  await new Promise((r) => setTimeout(r));
  assert.equal(await ask(answer("three")), "two");
});
test("failed answers are not kept and old ones survive an outage", async () => {
  forget();
  let time = 0;
  const now = () => time;
  const bad = () => Promise.resolve(new Response("no", { status: 500 }));
  assert.equal((await cached(url, {}, bad, now)).status, 500);
  assert.equal(await (await cached(url, {}, answer("ok"), now)).text(), "ok");
  time = 61_000;
  assert.equal(
    (await cached(url, {}, () => Promise.reject(Error()), now)).status,
    200,
  );
});
test("a saved change shows straight away", async () => {
  forget();
  const ask = (text) => cached(url, {}, answer(text)).then((r) => r.text());
  await ask("before");
  changed("PATCH", "/rest/v1/campsites", false, true);
  changed("POST", "/rest/v1/favourites", true, true);
  assert.equal(await ask("after"), "before");
  changed("PATCH", "/rest/v1/campsites", true, true);
  assert.equal(await ask("after"), "after");
});
test("every small picture exists in both formats", () => {
  for (const [name, widths] of Object.entries(SIZES))
    for (const w of widths)
      for (const type of ["webp", "avif"])
        assert.ok(existsSync(`public/img/${name}-${w}.${type}`), name + w);
  assert.match(picture("/county-view-1.webp").srcSet, /-320\.webp 320w/);
  assert.deepEqual(picture("https://a.test/b.jpg"), {
    src: "https://a.test/b.jpg",
  });
});
test("the site never says discover", () => {
  for (const file of readdirSync("app").filter((x) => /\.jsx$/.test(x)))
    if (!/^(link-audit|layout)\.jsx$/.test(file))
      assert.doesNotMatch(
        readFileSync("app/" + file, "utf8").replace(/discover-/g, ""),
        /discover/i,
        file,
      );
});
