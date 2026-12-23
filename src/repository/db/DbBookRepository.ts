import { and, asc, count, desc, eq, gte, inArray, isNotNull, isNull, lte, type SQL, sql } from "drizzle-orm";
import type { Book, BookFilter, BookSort, GenreCount, NewBook } from "../../domain/Book";
import { RepositoryError } from "../../exceptions/RepositoryError";
import { createCursorPage, type CursorPage } from "../../util/paging/CursorPage";
import type { CursorPageable } from "../../util/paging/CursorPageable";
import { createPage, type Page } from "../../util/paging/Page";
import type { Pageable } from "../../util/paging/Pageable";
import type { BookRepository } from "../BookRepository";
import { bookCursor } from "../memory/bookQuery";
import type { Database } from "./connection";
import { books } from "./schema";

/** The columns of the domain entity. created_at stays in the database. */
const bookColumns = {
  id: books.id,
  isbn: books.isbn,
  title: books.title,
  author: books.author,
  publisher: books.publisher,
  year: books.year,
  genre: books.genre,
  description: books.description,
  priceCents: books.priceCents,
  stock: books.stock,
  rating: books.rating,
  coverUrl: books.coverUrl,
};

const SORT_COLUMNS = { title: books.title, price: books.priceCents, year: books.year };

/** Keeps books in Postgres. Used when REPO_TYPE is DATABASE. */
export class DbBookRepository implements BookRepository {
  /** @param db the database to use */
  constructor(private readonly db: Database) {}

  async findOne(id: number): Promise<Book | null> {
    const rows = await run("find book", () =>
      this.db.select(bookColumns).from(books).where(eq(books.id, id)),
    );
    return rows[0] ?? null;
  }

  async findAll(): Promise<Book[]> {
    return run("list books", () => this.db.select(bookColumns).from(books).orderBy(books.id));
  }

  async findAllPaged(pageable: Pageable): Promise<Page<Book>> {
    return this.selectPage(undefined, [asc(books.id)], pageable);
  }

  async search(filter: BookFilter, sort: BookSort, pageable: Pageable): Promise<Page<Book>> {
    const column = SORT_COLUMNS[sort.field];
    const direction = sort.direction === "asc" ? asc : desc;
    // Only year can be null, and those books go last in both directions.
    const order = sort.field === "year" ? sql`${direction(column)} nulls last` : direction(column);
    return this.selectPage(toCondition(filter), [order, direction(books.id)], pageable);
  }

  async searchAfter(
    filter: BookFilter,
    sort: BookSort,
    { after, size }: CursorPageable,
  ): Promise<CursorPage<Book>> {
    const column = SORT_COLUMNS[sort.field];
    const direction = sort.direction === "asc" ? asc : desc;
    const comparison = sort.direction === "asc" ? sql.raw(">") : sql.raw("<");
    const matches = toCondition(filter);
    // One row more than needed shows whether there is a next page.
    const limit = size + 1;

    const select = (condition: SQL | undefined, order: SQL[], max: number) =>
      this.db
        .select(bookColumns)
        .from(books)
        .where(and(matches, condition))
        .orderBy(...order)
        .limit(max);

    const rows = await run("search books", async () => {
      const found: Book[] = [];
      if (after === null || after.value !== null) {
        // Comparing both columns at once lets Postgres jump to this place in the index.
        const position = after
          ? sql`(${column}, ${books.id}) ${comparison} (${after.value}, ${after.id})`
          : isNotNull(column);
        found.push(...(await select(position, [direction(column), direction(books.id)], limit)));
      }
      // Books without a year come after all the others, so they are read separately.
      if (sort.field === "year" && found.length < limit) {
        const position =
          after?.value === null ? sql`${books.id} ${comparison} ${after.id}` : undefined;
        const withoutYear = and(isNull(column), position);
        found.push(...(await select(withoutYear, [direction(books.id)], limit - found.length)));
      }
      return found;
    });
    return createCursorPage(rows, size, (book) => bookCursor(book, sort));
  }

  async countByGenre(): Promise<GenreCount[]> {
    return run("count genres", () =>
      this.db
        .select({ genre: books.genre, count: count() })
        .from(books)
        .groupBy(books.genre)
        .orderBy(asc(books.genre)),
    );
  }

  async save(book: NewBook): Promise<Book> {
    const rows = await run("save book", () =>
      this.db.insert(books).values(book).returning(bookColumns),
    );
    return rows[0];
  }

  async saveAll(newBooks: NewBook[]): Promise<number> {
    if (newBooks.length === 0) return 0;
    const rows = await run("save books", () =>
      this.db
        .insert(books)
        .values(newBooks)
        .onConflictDoNothing({ target: books.isbn })
        .returning({ id: books.id }),
    );
    return rows.length;
  }

  async update({ id, ...values }: Book): Promise<Book | null> {
    const rows = await run("update book", () =>
      this.db.update(books).set(values).where(eq(books.id, id)).returning(bookColumns),
    );
    return rows[0] ?? null;
  }

  async delete(id: number): Promise<Book | null> {
    const rows = await run("delete book", () =>
      this.db.delete(books).where(eq(books.id, id)).returning(bookColumns),
    );
    return rows[0] ?? null;
  }

  /** Loads one page and the total number of matches. */
  private async selectPage(
    condition: SQL | undefined,
    order: SQL[],
    pageable: Pageable,
  ): Promise<Page<Book>> {
    const [content, totals] = await run("search books", () =>
      Promise.all([
        this.db
          .select(bookColumns)
          .from(books)
          .where(condition)
          .orderBy(...order)
          .limit(pageable.size)
          .offset((pageable.page - 1) * pageable.size),
        this.db.select({ total: count() }).from(books).where(condition),
      ]),
    );
    return createPage(content, pageable, totals[0].total);
  }
}

/** Translates a filter to SQL. Criteria that are not set are ignored. */
function toCondition({ genre, author, yearFrom, yearTo, q, hasCover, ids }: BookFilter): SQL | undefined {
  return and(
    genre === undefined ? undefined : eq(books.genre, genre),
    author === undefined ? undefined : eq(books.author, author),
    yearFrom === undefined ? undefined : gte(books.year, yearFrom),
    yearTo === undefined ? undefined : lte(books.year, yearTo),
    hasCover ? isNotNull(books.coverUrl) : undefined,
    ids === undefined ? undefined : inArray(books.id, ids),
    // Must be the same expression as in books_search_idx, or the index is not used.
    q === undefined
      ? undefined
      : sql`(${books.title} || ' ' || ${books.author}) ilike ${`%${escapeLike(q)}%`}`,
  );
}

/** Escapes the characters that have a special meaning in LIKE patterns. */
function escapeLike(text: string): string {
  return text.replace(/[\\%_]/g, "\\$&");
}

/** Runs a query and turns database failures into a RepositoryError. */
async function run<T>(action: string, query: () => Promise<T>): Promise<T> {
  try {
    return await query();
  } catch (error) {
    throw new RepositoryError(`Could not ${action}`, error);
  }
}
