import { ChevronLeft, ChevronRight } from "lucide-react";
import Link from "next/link";
import { MAX_OFFSET, PAGE_SIZE, pageHref } from "../lib/pagination";

function PageDirection({ href, previous = false }) {
  const Icon = previous ? ChevronLeft : ChevronRight;
  const label = previous ? "Previous" : "Next";
  const content = (
    <>
      {previous && <Icon size={17} aria-hidden="true" />}
      {label}
      {!previous && <Icon size={17} aria-hidden="true" />}
    </>
  );
  const className =
    "pager-direction " + (previous ? "pager-previous" : "pager-next");
  return href ? (
    <Link
      className={className}
      href={href}
      prefetch={false}
      aria-label={label + " page"}
    >
      {content}
    </Link>
  ) : (
    <span className={className} aria-disabled="true">
      {content}
    </span>
  );
}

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
  const href = (number) => pageHref(path, number, params, anchor);
  if (page > Math.max(1, pages)) {
    return (
      <p>
        <Link className="btn" href={href(1)} prefetch={false}>
          Back to the first page
        </Link>
      </p>
    );
  }
  if (pages <= 1) return null;

  const displayed = [...new Set([1, page - 1, page, page + 1, pages])]
    .filter((number) => number >= 1 && number <= pages)
    .sort((a, b) => a - b);

  return (
    <nav className="result-pages" aria-label={label}>
      <div className="pager-surface">
        <p className="pager-summary">
          <strong>
            Showing {offset + 1}–{Math.min(offset + PAGE_SIZE, total)}
          </strong>
          <span> of {total} results</span>
        </p>
        <div className="pager-controls">
          <PageDirection
            previous
            href={page > 1 ? href(page - 1) : undefined}
          />
          <div className="pager-numbers">
            {displayed.map((number, index) => (
              <span className="pager-step" key={number}>
                {index > 0 && number - displayed[index - 1] > 1 && (
                  <span className="pager-gap" aria-hidden="true">
                    …
                  </span>
                )}
                <Link
                  href={href(number)}
                  prefetch={false}
                  aria-label={"Page " + number}
                  aria-current={number === page ? "page" : undefined}
                >
                  {number}
                </Link>
              </span>
            ))}
          </div>
          <PageDirection href={page < pages ? href(page + 1) : undefined} />
        </div>
      </div>
    </nav>
  );
}
