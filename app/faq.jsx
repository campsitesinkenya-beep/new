import { ChevronDown } from "lucide-react";
import { db, read } from "../lib/data";

export const faq = (topic) =>
  read(
    db
      .from("faqs")
      .select("question,answer")
      .eq("topic", topic)
      .eq("published", true)
      .is("campsite_id", null)
      .order("sort"),
  );
export default function Faq({ title, rows }) {
  if (!rows.length) return null;
  return (
    <section className="faq">
      <h2>{title}</h2>
      <div>
        {rows.map((x) => (
          <details key={x.question}>
            <summary>
              {x.question.replace("Campsites In Kenya", "Campsites in Kenya")}
              <ChevronDown size={19} aria-hidden="true" />
            </summary>
            <p>{x.answer}</p>
          </details>
        ))}
      </div>
    </section>
  );
}
