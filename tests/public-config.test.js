import { test } from "node:test";
import assert from "node:assert/strict";
import { publicConfig } from "../lib/public-config.js";
test("Camp Kenya builds without HCode public variables", () => {
  const config = publicConfig();
  assert.equal(config.endpoint, "https://bqzcgqqerhovffyjyarc.supabase.co");
  assert.match(config.publicKey, /^sb_publishable_/);
  assert.deepEqual(publicConfig(" ", ""), config);
});
test("a different project requires its own key", () => {
  assert.throws(() => publicConfig("https://other.supabase.co"));
  assert.deepEqual(publicConfig("https://other.supabase.co/", "test"), {
    endpoint: "https://other.supabase.co",
    publicKey: "test",
  });
});
