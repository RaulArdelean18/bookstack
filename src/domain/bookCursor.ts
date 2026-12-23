import type { Cursor } from "../util/paging/CursorPageable";
import type { Book, BookSort } from "./Book";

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
