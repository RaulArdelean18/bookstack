import { cacheLife, cacheTag } from "next/cache";
import { NotFoundError } from "../../exceptions/NotFoundError";
import { bookService } from "../../service/container";
import { bookIdSchema } from "../api/bookController";

const RELATED_BOOKS = 6;

/**
 * @param id the id of a book
 * @returns the name under which its page is cached
 */
export function bookTag(id: number): string {
  return `book-${id}`;
}

/**
 * Loads what the page of a book shows. The result is cached for a short time, so
 * popular books do not reach the database on every visit.
 *
 * @param id the id from the URL
 * @returns the book and its related books, or null if there is no such book
 */
export async function getBookPage(id: string) {
  "use cache";
  cacheLife("minutes");
  const parsed = bookIdSchema.safeParse(id);
  if (!parsed.success) return null;
  cacheTag(bookTag(parsed.data));
  try {
    const book = await bookService.getBook(parsed.data);
    return { book, related: await bookService.getRelatedBooks(book, RELATED_BOOKS) };
  } catch (error) {
    if (error instanceof NotFoundError) return null;
    throw error;
  }
}
