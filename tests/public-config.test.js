import { test } from "node:test";
import assert from "node:assert/strict";
import { serverKey, backendPath } from "../lib/public-config.js";
test("server accepts only a publishable key", () => {
  assert.throws(() => serverKey({}));
  assert.throws(() =>
    serverKey({ SUPABASE_PUBLISHABLE_KEY: "sb_secret_example" }),
  );
  assert.equal(
    serverKey({ SUPABASE_PUBLISHABLE_KEY: "sb_publishable_example" }),
    "sb_publishable_example",
  );
});
test("browser gateway only forwards supported resources", () => {
  for (const p of [
    "/auth/v1/token",
    "/rest/v1/rpc/ck_calendar",
    "/storage/v1/object/photos/abc/test.webp",
  ])
    assert.ok(backendPath(p));
  for (const p of [
    "/auth/v1/admin/users",
    "//example.com",
    "/storage/v1/object/photos/../test",
  ])
    assert.ok(!backendPath(p));
});
