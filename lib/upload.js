import { db, read } from "./data";
// Makes a phone photo small enough for the web, then stores it.
export async function photo(file, uid) {
  if (!file?.size) return null;
  if (
    file.size > 12582912 ||
    !["image/png", "image/jpeg", "image/webp"].includes(file.type)
  )
    throw Error("Choose a JPEG, PNG or WebP photo under 12 MB.");
  const bitmap = await createImageBitmap(file),
    canvas = document.createElement("canvas");
  const scale = Math.min(1, 1500 / Math.max(bitmap.width, bitmap.height));
  canvas.width = Math.max(1, Math.round(bitmap.width * scale));
  canvas.height = Math.max(1, Math.round(bitmap.height * scale));
  canvas.getContext("2d").drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  const image = await new Promise((resolve) =>
    canvas.toBlob(resolve, "image/webp", 0.84),
  );
  if (!image || image.type !== "image/webp" || image.size > 3145728)
    throw Error("Please choose a smaller photograph.");
  const path = uid + "/" + crypto.randomUUID() + ".webp";
  await read(db.storage.from("photos").upload(path, image));
  return db.storage.from("photos").getPublicUrl(path).data.publicUrl;
}
