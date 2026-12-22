import type { Book, BookFilter, BookSort } from "../../domain/Book";

/** Filtering and sorting shared by the repositories that keep books in memory. */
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
