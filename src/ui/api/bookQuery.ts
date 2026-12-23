import { z } from "zod";
import type { BookSort } from "../../domain/Book";
import type { Cursor } from "../../util/paging/CursorPageable";
import { decodeCursor, encodeCursor } from "../../util/paging/cursor";

/** The most books in one response. */
export const MAX_PAGE_SIZE = 100;
const MAX_INTEGER = 2_147_483_647; // largest value of a Postgres integer

const year = z.coerce.number().int().min(0).max(MAX_INTEGER).optional();
const text = z
  .string()
  .trim()
  .min(1)
  .refine((value) => !value.includes("\0"), "must not contain null characters")
  .optional();
/** The values a cursor may hold for each sort field. */
const CURSOR_VALUES = {
  title: z.string().refine((value) => !value.includes("\0")),
  price: z.int32(),
  year: z.int32().nullable(),
};

/** The id of a book, as written in a request. */
export const bookIdSchema = z.coerce.number<string>().int().positive().max(MAX_INTEGER);
/** The number of books on a page. */
export const pageSizeSchema = z.coerce.number().int().min(1).max(MAX_PAGE_SIZE);
/** The search criteria that REST and GraphQL have in common. */
export const filterFields = { genre: text, author: text, yearFrom: year, yearTo: year, q: text };

/**
 * @param text a cursor received from a client
 * @param sort the sort order of the request
 * @returns the position
 * @throws ValidationError if the cursor is malformed or belongs to another sort order
 */
export function readCursor(text: string, sort: BookSort): Cursor {
  return decodeCursor(text, orderName(sort), CURSOR_VALUES[sort.field]);
}

/**
 * @param cursor the position
 * @param sort the sort order the position belongs to
 * @returns the text to send to the client
 */
export function writeCursor(cursor: Cursor, sort: BookSort): string {
  return encodeCursor(cursor, orderName(sort));
}

function orderName({ field, direction }: BookSort): string {
  return `${field}:${direction}`;
}
