import { and, asc, count, desc, eq, gte, lte, type SQL, sql } from "drizzle-orm";
import type { Book, BookFilter, BookSort, NewBook } from "../../domain/Book";
import { RepositoryError } from "../../exceptions/RepositoryError";
import { createPage, type Page } from "../../util/paging/Page";
import type { Pageable } from "../../util/paging/Pageable";
import type { BookRepository } from "../BookRepository";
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
    const direction = sort.direction === "asc" ? asc(column) : desc(column);
    // Only year can be null, and those books go last in both directions.
    const order = sort.field === "year" ? sql`${direction} nulls last` : direction;
    return this.selectPage(toCondition(filter), [order, asc(books.id)], pageable);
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
function toCondition({ genre, author, yearFrom, yearTo, q }: BookFilter): SQL | undefined {
  return and(
    genre === undefined ? undefined : eq(books.genre, genre),
    author === undefined ? undefined : eq(books.author, author),
    yearFrom === undefined ? undefined : gte(books.year, yearFrom),
    yearTo === undefined ? undefined : lte(books.year, yearTo),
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
