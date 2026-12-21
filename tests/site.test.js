import test from "node:test";
import assert from "node:assert/strict";
import { add, parse } from "../lib/device.js";
import { blocks, headings, paragraphs, readMinutes } from "../lib/linking.js";
import { dailyLimit, placePhotos } from "../lib/place-photos.js";
import { placePhoto } from "../lib/places.js";
import { weekend } from "../lib/trips.js";
import { backendPath } from "../lib/public-config.js";
import { origin, SITE, xml } from "../lib/seo.js";

test("weekend shortcuts follow the calendar", () => {
  // 2026-12-22 is a Tuesday.
  assert.deepEqual(weekend("2026-12-22"), {
    checkin: "2026-12-25",
    checkout: "2026-12-27",
  });
  assert.equal(weekend("2026-12-22", 1).checkin, "2027-01-01");
  assert.equal(weekend("2026-12-25").checkin, "2026-12-25");
  assert.deepEqual(weekend("2026-12-26"), {
    checkin: "2026-12-26",
    checkout: "2026-12-27",
  });
  assert.equal(weekend("2026-12-26", 1).checkin, "2027-01-01");
  assert.equal(weekend("2026-12-27").checkin, "2027-01-01");
  assert.equal(weekend("2026-12-27", 1).checkin, "2027-01-08");
});
test("device lists ignore damaged data and keep the newest first", () => {
  assert.deepEqual(parse("nonsense"), []);
  assert.deepEqual(parse('[{"id":"1","name":"A","slug":"../x"}]'), []);
  const a = { id: "1", name: "A", slug: "a" },
    b = { id: "2", name: "B", slug: "b" };
  assert.deepEqual(add([a, b], b, 2), [b, a]);
  assert.equal(add([a], b, 1).length, 1);
});
test("guides become headings, lists and paragraphs", () => {
  const body =
    "Intro\n\n## Pick a place\n\n- **Lakes:** [Naivasha](/campsites/naivasha)\n- Hills\n\n1. One\n\n2. Two";
  const out = blocks(
    paragraphs(body, [{ href: "/destinations/naivasha", name: "Naivasha" }]),
  );
  assert.deepEqual(
    out.map((x) => [x.kind, x.items.length]),
    [
      ["p", 1],
      ["h2", 1],
      ["ul", 2],
      ["ol", 2],
    ],
  );
  assert.equal(out[2].items[0][0].text, "**Lakes:** ");
  assert.equal(out[2].items[0][1].href, "/destinations/naivasha");
  assert.deepEqual(headings(body), [
    { name: "Pick a place", id: "pick-a-place" },
  ]);
  assert.equal(readMinutes("word ".repeat(600)), 3);
});
test("every place photo carries a credit and licence", () => {
  for (const slug of ["maasai-mara", "naivasha", "nanyuki", "diani"]) {
    const p = placePhoto(slug);
    assert.ok(p.by && p.licence && p.licenceUrl && p.alt);
    assert.match(p.source, /^https:\/\/commons\.wikimedia\.org\/wiki\/File:/);
  }
  assert.equal(placePhoto("sagana"), null);
});
test("Google photos keep credits and respect the daily cap", async () => {
  const send = async (url) => ({
    ok: true,
    json: async () =>
      url.includes("/media")
        ? { photoUri: "https://lh3.googleusercontent.com/a" }
        : {
            googleMapsUri: "https://maps.google.com/?cid=1",
            photos: [
              {
                name: "places/abc/photos/def",
                authorAttributions: [
                  { displayName: "Jo", uri: "//maps.google.com/u" },
                ],
              },
              { name: "../bad" },
            ],
          },
  });
  assert.deepEqual(await placePhotos("abc", "k", send), {
    maps: "https://maps.google.com/?cid=1",
    photos: [
      {
        url: "https://lh3.googleusercontent.com/a",
        by: "Jo",
        link: "https://maps.google.com/u",
      },
    ],
  });
  let now = 0;
  const allow = dailyLimit(1, () => now);
  assert.ok(allow());
  assert.ok(!allow());
  now = 86400000;
  assert.ok(allow());
});
test("the live address is the default for search engines", () => {
  const { SITE_URL, SITE_INDEX } = process.env;
  delete process.env.SITE_URL;
  delete process.env.SITE_INDEX;
  assert.equal(origin(), SITE);
  process.env.SITE_INDEX = "off";
  assert.equal(origin(), null);
  delete process.env.SITE_INDEX;
  if (SITE_URL) process.env.SITE_URL = SITE_URL;
  if (SITE_INDEX) process.env.SITE_INDEX = SITE_INDEX;
  assert.match(
    xml([{ loc: "u", lastmod: "2026-12-01T10:00:00Z" }]),
    /<loc>u<\/loc><lastmod>2026-12-01<\/lastmod>/,
  );
  assert.ok(backendPath("/auth/v1/settings"));
});
