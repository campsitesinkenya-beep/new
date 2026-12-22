// Runs one job for many records. A group that is refused is tried again one
// record at a time, so a single problem never stops the rest.
export async function inBulk(ids, job, size = 40) {
  const done = [],
    failed = [];
  for (let i = 0; i < ids.length; i += size) {
    const part = ids.slice(i, i + size);
    try {
      done.push(...((await job(part)) ?? part));
    } catch (error) {
      if (part.length === 1) failed.push({ id: part[0], why: error.message });
      else
        for (const id of part)
          try {
            done.push(...((await job([id])) ?? [id]));
          } catch (e) {
            failed.push({ id, why: e.message });
          }
    }
  }
  const missed = ids.filter(
    (id) => !done.includes(id) && !failed.some((f) => f.id === id),
  );
  for (const id of missed)
    failed.push({ id, why: "It was already changed or removed." });
  return { done, failed };
}
export function report({ done, failed }, verb, nameOf) {
  const n = (x) => x + (x === 1 ? " record" : " records");
  if (!failed.length) return n(done.length) + " " + verb + ".";
  const [first] = failed;
  return (
    (done.length ? n(done.length) + " " + verb + ". " : "") +
    n(failed.length) +
    " could not be changed. " +
    nameOf(first.id) +
    ": " +
    first.why
  );
}
// Photo files are matched to camps by name: mara-camp.jpg, or mara-camp-2.jpg
// for a second photo of the same camp.
export function matchPhotos(names, camps) {
  const bySlug = new Map(camps.map((c) => [c.slug, c]));
  return names.map((name) => {
    const base = name
      .replace(/^.*[\\/]/, "")
      .replace(/\.[a-z0-9]+$/i, "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "");
    return (
      bySlug.get(base) || bySlug.get(base.replace(/-\d{1,2}$/, "")) || null
    );
  });
}
