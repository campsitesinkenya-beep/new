// Makes the small WebP and AVIF copies in public/img from the full pictures.
// Run it again after changing a picture: node scripts/pictures.mjs [name]
import sharp from "sharp";
import { existsSync } from "node:fs";
import { SIZES } from "../lib/pictures.js";

const out = new URL("../public/img/", import.meta.url).pathname;
const root = new URL("../public/", import.meta.url).pathname;
const sheet = new URL("../art/areas.webp", import.meta.url).pathname;
async function save(image, name, widths) {
  for (const w of widths) {
    const small = (await image()).resize(w);
    await small
      .clone()
      .webp({ quality: 66, effort: 6 })
      .toFile(`${out}${name}-${w}.webp`);
    await small
      .clone()
      .avif({ quality: 48, effort: 6 })
      .toFile(`${out}${name}-${w}.avif`);
  }
}
// Four camp scenes share one sheet.
async function area(i) {
  const { width, height } = await sharp(sheet).metadata();
  return sharp(sheet).extract({
    left: (i % 2) * (width / 2) + 2,
    top: Math.floor(i / 2) * (height / 2) + 2,
    width: width / 2 - 4,
    height: height / 2 - 4,
  });
}
// The phone picture keeps the campers and adds sky above them for the words.
async function phone() {
  const crop = await sharp(root + "sunset.webp")
    .extract({ left: 945, top: 0, width: 800, height: 682 })
    .resize(828)
    .toBuffer({ resolveWithObject: true });
  const { height } = crop.info,
    tall = 1240,
    top = tall - height;
  const sky = await sharp(crop.data)
    .extract({ left: 0, top: 0, width: 828, height: 170 })
    .flip()
    .resize(828, top + 60, { fit: "fill" })
    .blur(22)
    .toBuffer();
  const fade = Buffer.from(
    `<svg width="828" height="${height}"><defs><linearGradient id="g" x2="0" y2="1"><stop offset="0" stop-opacity="0"/><stop offset=".09"/></linearGradient></defs><rect width="828" height="${height}" fill="url(#g)"/></svg>`,
  );
  const people = await sharp(crop.data)
    .ensureAlpha()
    .composite([{ input: fade, blend: "dest-in" }])
    .png()
    .toBuffer();
  return sharp(
    await sharp({
      create: { width: 828, height: tall, channels: 3, background: "#7d5a6b" },
    })
      .composite([
        { input: sky, left: 0, top: 0 },
        { input: people, left: 0, top },
      ])
      .png()
      .toBuffer(),
  );
}
const only = process.argv[2];
for (const [name, widths] of Object.entries(SIZES)) {
  if (only && only !== name) continue;
  if (/^area-/.test(name)) await save(() => area(+name.at(-1)), name, widths);
  else if (name === "sunset-phone") await save(phone, name, widths);
  else if (existsSync(root + name + ".webp"))
    await save(async () => sharp(root + name + ".webp"), name, widths);
  else throw Error("No picture called " + name);
}
