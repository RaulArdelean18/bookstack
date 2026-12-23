import { z } from "zod";
import { BOOK_SORT_FIELDS, type BookFilter, type BookSort } from "../../domain/Book";
import { ValidationError } from "../../exceptions/ValidationError";
import type { BookService } from "../../service/BookService";
import {
  bookIdSchema,
  filterFields,
  MAX_PAGE_SIZE,
  pageSizeSchema,
  readCursor,
  writeCursor,
} from "./bookQuery";
import { toErrorResponse } from "./errorHandler";
import { parse } from "./parse";

/** Ids separated by commas, for example "3,14,15". */
const idList = z
  .string()
  .transform((value) => value.split(","))
  .pipe(z.array(bookIdSchema).max(MAX_PAGE_SIZE))
  .optional();

/** Handles the book endpoints: validates the request, calls the service and returns JSON. */
export class BookController {
  private readonly querySchema;

  /**
   * @param books the catalog service
   * @param defaultPageSize page size used when the request does not set one
   */
  constructor(
    private readonly books: BookService,
    defaultPageSize: number,
  ) {
    this.querySchema = z.object({
      page: z.coerce.number().int().min(1).optional(),
      cursor: z.string().optional(),
      size: pageSizeSchema.default(defaultPageSize),
      sort: z.enum(BOOK_SORT_FIELDS).default("title"),
      direction: z.enum(["asc", "desc"]).default("asc"),
      ...filterFields,
      ids: idList,
    });
  }

  /**
   * Handles GET /api/books. Uses keyset pagination when the request has a cursor (an empty
   * one asks for the first page), and page numbers otherwise.
   *
   * @param request the request; its query string holds the filters, sort and page
   * @returns one page of books, or status 400 if a parameter is invalid
   */
  async list(request: Request): Promise<Response> {
    try {
      const params = Object.fromEntries(new URL(request.url).searchParams);
      const query = parse(this.querySchema, params);
      const { page, cursor, size, sort: field, direction, ...filter } = query;
      const sort = { field, direction };
      if (cursor === undefined) {
        return Response.json(await this.books.searchBooks(filter, sort, { page: page ?? 1, size }));
      }
      if (page !== undefined) {
        throw new ValidationError(["cursor: cannot be combined with page"]);
      }
      return Response.json(await this.listAfter(filter, sort, cursor, size));
    } catch (error) {
      return toErrorResponse(error);
    }
  }

  /** Loads the page after a cursor and encodes the cursor of the next one. */
  private async listAfter(filter: BookFilter, sort: BookSort, cursor: string, size: number) {
    const after = cursor === "" ? null : readCursor(cursor, sort);
    const { content, next } = await this.books.searchBooksAfter(filter, sort, { after, size });
    return { content, size, nextCursor: next && writeCursor(next, sort) };
  }

  /**
   * Handles GET /api/books/:id.
   *
   * @param id the id from the URL
   * @returns the book, status 404 if it does not exist, or status 400 if the id is malformed
   */
  async get(id: string): Promise<Response> {
    try {
      return Response.json(await this.books.getBook(parse(bookIdSchema, id, "id")));
    } catch (error) {
      return toErrorResponse(error);
    }
  }
}
