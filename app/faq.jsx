import { ChevronDown } from "lucide-react";
import { db, read } from "../lib/data";
import { jsonLd } from "../lib/seo";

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
  const schema = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: rows.map((x) => ({
      "@type": "Question",
      name: x.question,
      acceptedAnswer: { "@type": "Answer", text: x.answer },
    })),
  };
  return (
    <section className="faq">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: jsonLd(schema) }}
      />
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
