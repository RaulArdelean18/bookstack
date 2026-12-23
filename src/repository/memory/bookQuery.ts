import type { Book, BookFilter, BookSort, GenreCount, NewBook } from "../../domain/Book";
import { createCursorPage, type CursorPage } from "../../util/paging/CursorPage";
import type { Cursor, CursorPageable } from "../../util/paging/CursorPageable";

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
      (filter.ids === undefined || filter.ids.includes(book.id)) &&
      (!filter.hasCover || book.coverUrl !== null) &&
      (q === undefined || `${book.title} ${book.author}`.toLowerCase().includes(q)),
  );
  return matches.sort((a, b) => compareCursors(bookCursor(a, sort), bookCursor(b, sort), sort));
}

/**
 * Finds the books that come after a position.
 *
 * @param books all books
 * @param filter the search criteria
 * @param sort the order of the results
 * @param pageable the position to continue from and the page size
 * @returns the next page of matching books
 */
export function queryBooksAfter(
  books: Book[],
  filter: BookFilter,
  sort: BookSort,
  { after, size }: CursorPageable,
): CursorPage<Book> {
  const sorted = queryBooks(books, filter, sort);
  const rest = after
    ? sorted.filter((book) => compareCursors(bookCursor(book, sort), after, sort) > 0)
    : sorted;
  return createCursorPage(rest.slice(0, size + 1), size, (book) => bookCursor(book, sort));
}

/**
 * Returns the position of a book in a sorted list.
 *
 * @param book the book
 * @param sort the order of the list
 * @returns the value the book is sorted by, and its id
 */
export function bookCursor(book: Book, { field }: BookSort): Cursor {
  const value = { title: book.title, price: book.priceCents, year: book.year }[field];
  return { value, id: book.id };
}

/**
 * Compares two positions. Equal values are ordered by id, so the order is always the same.
 * Books without a value go last in both directions.
 */
function compareCursors(a: Cursor, b: Cursor, { direction }: BookSort): number {
  const sign = direction === "asc" ? 1 : -1;
  const byId = sign * (a.id - b.id);
  if (a.value === null || b.value === null) {
    return Number(a.value === null) - Number(b.value === null) || byId;
  }
  if (typeof a.value === "string") return sign * a.value.localeCompare(String(b.value)) || byId;
  return sign * (a.value - Number(b.value)) || byId;
}

/**
 * Counts the books of each genre.
 *
 * @param books all books
 * @returns every genre with its number of books, in alphabetical order
 */
export function countGenres(books: Book[]): GenreCount[] {
  const counts = new Map<string, number>();
  for (const { genre } of books) counts.set(genre, (counts.get(genre) ?? 0) + 1);
  return [...counts]
    .map(([genre, count]) => ({ genre, count }))
    .sort((a, b) => a.genre.localeCompare(b.genre));
}

/**
 * Leaves out books whose ISBN is already stored or appears earlier in the list.
 *
 * @param stored the books already in the repository
 * @param books the books to add
 * @returns the books that can be added; books without an ISBN are always kept
 */
export function skipKnownIsbns(stored: Book[], books: NewBook[]): NewBook[] {
  const known = new Set(stored.map((book) => book.isbn));
  return books.filter((book) => {
    if (book.isbn === null) return true;
    if (known.has(book.isbn)) return false;
    known.add(book.isbn);
    return true;
  });
}
