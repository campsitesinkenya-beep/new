import { ChevronLeft, ChevronRight } from "lucide-react";
import { MAX_OFFSET, PAGE_SIZE, pageHref } from "../lib/pagination";

export default function Pagination({
  path,
  offset,
  total,
  params,
  anchor,
  label = "Result pages",
}) {
  const page = offset / PAGE_SIZE + 1;
  const pages = Math.min(
    Math.ceil(total / PAGE_SIZE),
    Math.floor(MAX_OFFSET / PAGE_SIZE) + 1,
  );
  if (page > Math.max(1, pages)) {
    return (
      <p>
        <a className="btn" href={pageHref(path, 1, params, anchor)}>
          Back to the first page
        </a>
      </p>
    );
  }
  if (pages <= 1) return null;

  const displayed = [...new Set([1, page - 1, page, page + 1, pages])]
    .filter((number) => number >= 1 && number <= pages)
    .sort((a, b) => a - b);

  return (
    <nav className="result-pages" aria-label={label}>
      {page > 1 && (
        <a
          className="result-page-arrow"
          href={pageHref(path, page - 1, params, anchor)}
          aria-label="Previous page"
        >
          <ChevronLeft size={19} aria-hidden="true" />
        </a>
      )}
      {displayed.map((number, index) => (
        <span className="result-page-step" key={number}>
          {index > 0 && number - displayed[index - 1] > 1 && (
            <span aria-hidden="true">…</span>
          )}
          <a
            href={pageHref(path, number, params, anchor)}
            aria-label={"Page " + number}
            aria-current={number === page ? "page" : undefined}
          >
            {number}
          </a>
        </span>
      ))}
      {page < pages && (
        <a
          className="result-page-arrow"
          href={pageHref(path, page + 1, params, anchor)}
          aria-label="Next page"
        >
          <ChevronRight size={19} aria-hidden="true" />
        </a>
      )}
    </nav>
  );
}
