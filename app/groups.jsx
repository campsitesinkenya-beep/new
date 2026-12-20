import { ArrowUpRight } from "lucide-react";
import { db, read } from "../lib/data";
import { channel } from "../lib/directory";
export default async function Groups() {
  const links = (
    await read(
      db
        .from("group_links")
        .select("id,label,url")
        .eq("published", true)
        .order("sort")
        .order("label"),
    )
  ).filter((x) => channel(x.url));
  if (!links.length) return null;
  return (
    <section className="panel">
      <h3>Camping groups & channels</h3>
      {links.map((x) => (
        <a
          key={x.id}
          className="guide"
          href={x.url}
          target="_blank"
          data-event="group_click"
          rel="noopener noreferrer"
        >
          <img
            width="24"
            height="24"
            src={"/brands/" + channel(x.url).toLowerCase() + ".svg"}
            alt=""
          />
          <span>
            {x.label}
            <small className="block">{channel(x.url)}</small>
          </span>
          <ArrowUpRight size={16} aria-hidden="true" />
        </a>
      ))}
    </section>
  );
}
