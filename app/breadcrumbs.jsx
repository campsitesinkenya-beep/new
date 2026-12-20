import { ChevronRight, House } from "lucide-react";
import { jsonLd, origin } from "../lib/seo";

export default function Breadcrumbs({ links, title, path }) {
  const items = links || [
    ["Home", "/"],
    [title, path],
  ];
  const base = !links && origin();
  return (
    <>
      <div role="navigation" aria-label="Breadcrumb" className="ck-trail">
        <ol>
          {items.map(([label, href], i) => (
            <li key={href}>
              {i > 0 && <ChevronRight size={15} aria-hidden="true" />}
              {i === items.length - 1 ? (
                <span aria-current="page">{label}</span>
              ) : (
                <a href={href}>
                  {i === 0 && <House size={15} aria-hidden="true" />}
                  {label}
                </a>
              )}
            </li>
          ))}
        </ol>
      </div>
      {base && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: jsonLd({
              "@context": "https://schema.org",
              "@type": "BreadcrumbList",
              itemListElement: items.map(([name, href], i) => ({
                "@type": "ListItem",
                position: i + 1,
                name,
                item: base + href,
              })),
            }),
          }}
        />
      )}
    </>
  );
}
