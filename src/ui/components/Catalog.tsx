import Link from "next/link";
import { bookService, config } from "../../service/container";
import {
  type CatalogQuery,
  catalogHref,
  parseCatalogQuery,
  SORT_OPTIONS,
} from "../catalog/catalogQuery";
import { formatNumber } from "../catalog/format";
import { BookCard } from "./BookCard";
import { Pagination } from "./Pagination";
import { SortSelect } from "./SortSelect";

/** Covers in the first row are visible right away, so they should not wait. */
const FIRST_ROW = 6;
export const GRID = "grid grid-cols-2 gap-x-5 gap-y-10 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6";

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

/** The page of books requested in the URL. */
export async function Catalog({ searchParams }: { searchParams: SearchParams }) {
  const query = parseCatalogQuery(await searchParams);
  const result = await bookService.searchBooks(
    { q: query.q || undefined, genre: query.genre || undefined },
    SORT_OPTIONS[query.sort].sort,
    { page: query.page, size: config.PAGE_SIZE },
  );

  return (
    <section aria-labelledby="results">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 id="results" className="font-serif text-3xl first-letter:uppercase">
            {query.genre || "All books"}
          </h1>
          <p role="status" className="mt-1 text-muted">
            {formatNumber(result.totalElements)} {result.totalElements === 1 ? "book" : "books"}
            {query.q && ` for “${query.q}”`}
          </p>
        </div>
        <SortSelect query={query} />
      </div>
      {result.content.length === 0 ? (
        <EmptyResult query={query} pastLastPage={result.totalElements > 0} />
      ) : (
        <ul className={GRID}>
          {result.content.map((book, i) => (
            <li key={book.id}>
              <BookCard book={book} eager={i < FIRST_ROW} />
            </li>
          ))}
        </ul>
      )}
      {result.content.length > 0 && <Pagination query={query} totalPages={result.totalPages} />}
    </section>
  );
}

function EmptyResult({ query, pastLastPage }: { query: CatalogQuery; pastLastPage: boolean }) {
  let message = "No books match. Check the spelling, or try fewer words.";
  let href = "/";
  let action = "Show all books";
  if (pastLastPage) {
    message = "This page does not exist.";
    href = catalogHref(query);
    action = "Go to the first page";
  } else if (query.genre && query.q) {
    message = "No books match in this genre.";
    href = catalogHref(query, { genre: "" });
    action = "Search in all genres";
  }
  return (
    <div className="rounded-xs bg-surface px-6 py-16 text-center">
      <p>{message}</p>
      <Link
        href={href}
        className="mt-3 inline-block font-bold text-accent underline underline-offset-4"
      >
        {action}
      </Link>
    </div>
  );
}

/** Placeholder with the same shape as the catalog, shown until the books arrive. */
export function CatalogSkeleton() {
  return (
    <div>
      <p className="mb-6 flex h-17 items-end text-muted">Loading books…</p>
      <div aria-hidden="true" className={GRID}>
        {Array.from({ length: 12 }, (_, i) => (
          <div key={i} className="aspect-[2/3] rounded-xs bg-surface motion-safe:animate-pulse" />
        ))}
      </div>
    </div>
  );
}
