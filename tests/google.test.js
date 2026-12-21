import test from "node:test";
import assert from "node:assert/strict";
import { GTM, tagManager } from "../lib/google.js";

function run({ path = "/", stored = null, navigator = {} } = {}) {
  const added = [];
  const window = {
    requestIdleCallback: (fn) => fn(),
    localStorage: { getItem: () => stored },
    location: { pathname: path },
  };
  const document = {
    readyState: "complete",
    createElement: () => ({}),
    head: { appendChild: (el) => added.push(el.src) },
  };
  new Function("window", "document", "navigator", tagManager)(
    window,
    document,
    navigator,
  );
  return added;
}
test("Tag Manager loads for visitors who allow it", () => {
  assert.deepEqual(run({ path: "/campsites" }), [
    "https://www.googletagmanager.com/gtm.js?id=" + GTM,
  ]);
});
test("Tag Manager respects opt-outs and private pages", () => {
  assert.deepEqual(run({ stored: "off" }), []);
  assert.deepEqual(run({ navigator: { globalPrivacyControl: true } }), []);
  assert.deepEqual(run({ navigator: { doNotTrack: "1" } }), []);
  for (const path of ["/account", "/login", "/reset", "/track"])
    assert.deepEqual(run({ path }), [], path);
});
