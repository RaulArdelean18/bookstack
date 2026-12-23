import { z } from "zod";
import { BOOK_SORT_FIELDS, type Book, type GenreCount } from "../../../domain/Book";
import { bookCursor } from "../../../domain/bookCursor";
import { NotFoundError } from "../../../exceptions/NotFoundError";
import { ValidationError } from "../../../exceptions/ValidationError";
import type { BookService } from "../../../service/BookService";
import { bookIdSchema, filterFields, pageSizeSchema, readCursor, writeCursor } from "../bookQuery";
import { parse } from "../parse";

/** The most times one request may load books. */
const MAX_LOADS = 20;

/** Data kept while one request is answered. */
export interface GraphQLContext {
  loads: number;
}

type Args = Record<string, unknown>;

/**
 * Creates the functions that load the data for each field of the schema.
 *
 * @param books the catalog service
 * @param defaultPageSize page size used when the request does not set one
 * @returns the resolvers
 */
export function createResolvers(books: BookService, defaultPageSize: number) {
  const booksSchema = z.object({
    first: pageSizeSchema.default(defaultPageSize),
    after: z.string().optional(),
    sort: z.enum(BOOK_SORT_FIELDS).default("title"),
    direction: z.enum(["asc", "desc"]).default("asc"),
    ...filterFields,
  });
  const relatedSchema = z.object({ first: z.int().min(1).max(20).default(6) });

  return {
    Query: {
      async books(_parent: unknown, args: Args, context: GraphQLContext) {
        countLoad(context);
        const query = parse(booksSchema, withoutNulls(args));
        const { first: size, after, sort: field, direction, ...filter } = query;
        const sort = { field, direction };
        const { content, next } = await books.searchBooksAfter(filter, sort, {
          after: after === undefined ? null : readCursor(after, sort),
          size,
        });
        const edges = content.map((node) => ({
          node,
          cursor: writeCursor(bookCursor(node, sort), sort),
        }));
        return {
          edges,
          pageInfo: { hasNextPage: next !== null, endCursor: edges.at(-1)?.cursor ?? null },
        };
      },

      async book(_parent: unknown, args: Args, context: GraphQLContext) {
        countLoad(context);
        try {
          return await books.getBook(parse(bookIdSchema, args.id, "id"));
        } catch (error) {
          if (error instanceof NotFoundError) return null;
          throw error;
        }
      },

      genres(_parent: unknown, _args: Args, context: GraphQLContext) {
        countLoad(context);
        return books.getGenres();
      },
    },

    Book: {
      related(book: Book, args: Args, context: GraphQLContext) {
        countLoad(context);
        return books.getRelatedBooks(book, parse(relatedSchema, withoutNulls(args)).first);
      },
    },

    Genre: {
      name: ({ genre }: GenreCount) => genre,
      bookCount: ({ count }: GenreCount) => count,
    },

    // The names used in the schema and the values used by the services.
    BookSortField: { TITLE: "title", PRICE: "price", YEAR: "year" },
    SortDirection: { ASC: "asc", DESC: "desc" },
  };
}

/**
 * Counts one more trip to the storage. A single GraphQL request can repeat a field or nest it
 * in itself, so without a limit it could keep the database busy for a long time.
 */
function countLoad(context: GraphQLContext): void {
  if (++context.loads > MAX_LOADS) {
    throw new ValidationError([`request: loads books more than ${MAX_LOADS} times`]);
  }
}

/** In GraphQL, null means the same as leaving an argument out. */
function withoutNulls(args: Args): Args {
  return Object.fromEntries(Object.entries(args).filter(([, value]) => value !== null));
}
