import type { Book, BookFilter, BookSort } from "../../domain/Book";

/**
 * Filters and sorts books. Shared by the repositories that keep books in memory.
 *
 * @param books all books
 * @param filter the search criteria
 * @param sort the order of the results
 * @returns a new list with the matching books
 */
export function queryBooks(books: Book[], filter: BookFilter, sort: BookSort): Book[] {
  const q = filter.q?.toLowerCase();
  const matches = books.filter(
    (book) =>
      (filter.genre === undefined || book.genre === filter.genre) &&
      (filter.author === undefined || book.author === filter.author) &&
      (filter.yearFrom === undefined || (book.year !== null && book.year >= filter.yearFrom)) &&
      (filter.yearTo === undefined || (book.year !== null && book.year <= filter.yearTo)) &&
      (q === undefined || `${book.title} ${book.author}`.toLowerCase().includes(q)),
  );
  return matches.sort((a, b) => compareBooks(a, b, sort));
}

/**
 * Compares two books by the sort field. Ties are broken by id, so the order is always the same.
 */
function compareBooks(a: Book, b: Book, { field, direction }: BookSort): number {
  const sign = direction === "asc" ? 1 : -1;
  if (field === "title") return sign * a.title.localeCompare(b.title) || a.id - b.id;
  if (field === "price") return sign * (a.priceCents - b.priceCents) || a.id - b.id;
  // Books without a year go last in both directions.
  if (a.year === null || b.year === null) {
    return Number(a.year === null) - Number(b.year === null) || a.id - b.id;
  }
  return sign * (a.year - b.year) || a.id - b.id;
}
