import Link from "next/link";
import { type CatalogQuery, catalogHref } from "../catalog/catalogQuery";
import { formatNumber } from "../catalog/format";
import { pageNumbers } from "../catalog/pageNumbers";

const LINK = "flex h-10 min-w-10 items-center justify-center rounded-xs px-3 tabular-nums";

/** Links to the other pages of results. */
export function Pagination({ query, totalPages }: { query: CatalogQuery; totalPages: number }) {
  if (totalPages <= 1) return null;
  const { page } = query;
  return (
    <nav aria-label="Pages" className="mt-12 flex flex-wrap items-center justify-center gap-1">
      {page > 1 && (
        <Link href={catalogHref(query, { page: page - 1 })} rel="prev" className={`${LINK} hover:bg-surface`}>
          Previous
        </Link>
      )}
      {pageNumbers(page, totalPages).map((number, i) =>
        number === null ? (
          <span key={`gap-${i}`} aria-hidden="true" className="px-1 text-muted">
            …
          </span>
        ) : (
          <Link
            key={number}
            href={catalogHref(query, { page: number })}
            aria-label={`Page ${number}`}
            aria-current={number === page ? "page" : undefined}
            className={`${LINK} hover:bg-surface aria-[current]:bg-accent aria-[current]:font-bold aria-[current]:text-background`}
          >
            {formatNumber(number)}
          </Link>
        ),
      )}
      {page < totalPages && (
        <Link href={catalogHref(query, { page: page + 1 })} rel="next" className={`${LINK} hover:bg-surface`}>
          Next
        </Link>
      )}
    </nav>
  );
}
