import test from "node:test";
import assert from "node:assert/strict";
import { channel, mailLink, safeSearch } from "../lib/directory.js";
test("only approved group and publication URLs are displayed", () => {
  for (const [url, name] of [
    ["facebook.com/groups/camp", "Facebook"],
    ["t.me/+group", "Telegram"],
    ["chat.whatsapp.com/group", "WhatsApp"],
    ["camp.substack.com", "Substack"],
    ["discord.gg/group", "Discord"],
  ])
    assert.equal(channel("https://" + url), name);
  for (const url of [
    "http://t.me/unsafe",
    "javascript:alert(1)",
    "https://discord.gg.example.org/x",
    "https://t.me@evil.org/x",
    "https://facebook.com/profile",
  ])
    assert.equal(channel(url), null);
});
test("public email uses only an address with no message or headers", () => {
  assert.equal(mailLink("info@example.org"), "mailto:info@example.org");
  assert.equal(mailLink("info@example.org?bcc=someone"), null);
  assert.equal(mailLink(null), null);
});
test("search metrics skip contact details", () => {
  assert.equal(safeSearch("Naivasha"), "naivasha");
  assert.equal(safeSearch("name@example.org"), null);
  assert.equal(safeSearch("+254700000000"), null);
});
