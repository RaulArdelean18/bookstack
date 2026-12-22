import { z } from "zod";
import { BOOK_SORT_FIELDS } from "../../domain/Book";
import { ValidationError } from "../../exceptions/ValidationError";
import type { BookService } from "../../service/BookService";
import { toErrorResponse } from "./errorHandler";

const MAX_PAGE_SIZE = 100;
const MAX_INTEGER = 2_147_483_647; // largest value of a Postgres integer
const year = z.coerce.number().int().min(0).max(MAX_INTEGER).optional();
const text = z
  .string()
  .trim()
  .min(1)
  .refine((value) => !value.includes("\0"), "must not contain null characters")
  .optional();
const idSchema = z.coerce.number().int().positive().max(MAX_INTEGER);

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
      page: z.coerce.number().int().min(1).default(1),
      size: z.coerce.number().int().min(1).max(MAX_PAGE_SIZE).default(defaultPageSize),
      sort: z.enum(BOOK_SORT_FIELDS).default("title"),
      direction: z.enum(["asc", "desc"]).default("asc"),
      genre: text,
      author: text,
      yearFrom: year,
      yearTo: year,
      q: text,
    });
  }

  /**
   * Handles GET /api/books.
   *
   * @param request the request; its query string holds the filters, sort and page
   * @returns one page of books, or status 400 if a parameter is invalid
   */
  async list(request: Request): Promise<Response> {
    try {
      const params = Object.fromEntries(new URL(request.url).searchParams);
      const { page, size, sort, direction, ...filter } = parse(this.querySchema, params);
      return Response.json(
        await this.books.searchBooks(filter, { field: sort, direction }, { page, size }),
      );
    } catch (error) {
      return toErrorResponse(error);
    }
  }

  /**
   * Handles GET /api/books/:id.
   *
   * @param id the id from the URL
   * @returns the book, status 404 if it does not exist, or status 400 if the id is malformed
   */
  async get(id: string): Promise<Response> {
    try {
      return Response.json(await this.books.getBook(parse(idSchema, id, "id")));
    } catch (error) {
      return toErrorResponse(error);
    }
  }
}

/**
 * Validates a value from the request.
 *
 * @param schema the expected shape
 * @param value the raw value
 * @param name name to show in errors when the value is not an object
 * @returns the parsed value
 * @throws ValidationError if the value does not match the schema
 */
function parse<T>(schema: z.ZodType<T>, value: unknown, name = ""): T {
  const result = schema.safeParse(value);
  if (result.success) return result.data;
  throw new ValidationError(
    result.error.issues.map((issue) => `${issue.path.join(".") || name}: ${issue.message}`),
  );
}
