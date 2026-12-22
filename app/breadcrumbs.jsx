import { ChevronRight, Ellipsis, House } from "lucide-react";
import { jsonLd, origin } from "../lib/seo";
import "./breadcrumbs.css";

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
          {items.map(([label, href], i) => {
            const middle = i > 0 && i < items.length - 2;
            const short = label.replace(/ County$/, "");
            return (
              <li key={href} data-middle={middle ? "" : undefined}>
                {i > 0 && <ChevronRight size={16} aria-hidden="true" />}
                {i === items.length - 1 ? (
                  <span aria-current="page" title={label}>
                    <b>{label}</b>
                  </span>
                ) : (
                  <a
                    href={href}
                    // Phones hide some of these words.
                    aria-label={label}
                    title={middle ? label : undefined}
                  >
                    {i === 0 && <House size={17} aria-hidden="true" />}
                    <b>
                      {short}
                      {short !== label && <i>{" County"}</i>}
                    </b>
                    {middle && (
                      <Ellipsis
                        size={19}
                        className="ck-dots"
                        aria-hidden="true"
                      />
                    )}
                  </a>
                )}
              </li>
            );
          })}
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
