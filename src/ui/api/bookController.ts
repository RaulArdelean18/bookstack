import { z } from "zod";
import { BOOK_SORT_FIELDS } from "../../domain/Book";
import { ValidationError } from "../../exceptions/ValidationError";
import type { BookService } from "../../service/BookService";
import { toErrorResponse } from "./errorHandler";

const MAX_PAGE_SIZE = 100;
const year = z.coerce.number().int().min(0).optional();
const text = z.string().trim().min(1).optional();
const idSchema = z.coerce.number().int().positive();

export class BookController {
  private readonly querySchema;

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

  async get(id: string): Promise<Response> {
    try {
      return Response.json(await this.books.getBook(parse(idSchema, id, "id")));
    } catch (error) {
      return toErrorResponse(error);
    }
  }
}

function parse<T>(schema: z.ZodType<T>, value: unknown, name = ""): T {
  const result = schema.safeParse(value);
  if (result.success) return result.data;
  throw new ValidationError(
    result.error.issues.map((issue) => `${issue.path.join(".") || name}: ${issue.message}`),
  );
}
