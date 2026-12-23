import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { type Book, BOOK_SORT_FIELDS, type BookFilter, type BookSort } from "@/src/domain/Book";
import { RepositoryError } from "@/src/exceptions/RepositoryError";
import type { BookRepository } from "@/src/repository/BookRepository";
import { FileBookRepository } from "@/src/repository/file/FileBookRepository";
import { InMemoryBookRepository } from "@/src/repository/memory/InMemoryBookRepository";
import { DbBookRepository } from "@/src/repository/db/DbBookRepository";
import type { Cursor } from "@/src/util/paging/CursorPageable";
import { newBook } from "../fixtures";
import { createTestDatabase, type TestDatabase } from "../testDatabase";

let dir: string;
let database: TestDatabase;
beforeAll(async () => { database = await createTestDatabase(); }, 60_000);
afterAll(() => database.close());
beforeEach(async () => {
  dir = await mkdtemp(join(tmpdir(), "bookstack-"));
  await database.clear();
});
afterEach(() => rm(dir, { recursive: true }));

const implementations: [string, () => BookRepository][] = [
  ["MEMORY", () => new InMemoryBookRepository()],
  ["FILE", () => new FileBookRepository(join(dir, "books.json"))],
  ["DATABASE", () => new DbBookRepository(database.db)],
];

// Every implementation has to pass the same tests.
describe.each(implementations)("BookRepository (%s)", (_name, create) => {
  let books: BookRepository;
  const byTitle: BookSort = { field: "title", direction: "asc" };
  const all = { page: 1, size: 10 };

  beforeEach(async () => {
    books = create();
    await books.save(newBook({ title: "Dune", author: "Frank Herbert", genre: "science fiction", year: 1965, priceCents: 1500 }));
    await books.save(newBook({ title: "Emma", author: "Jane Austen", genre: "romance", year: 1815, priceCents: 900 }));
    await books.save(newBook({ title: "Beowulf", author: "Unknown", genre: "fantasy", year: null, priceCents: 900 }));
  });

  const titles = async (...args: Parameters<BookRepository["search"]>) =>
    (await books.search(...args)).content.map((book) => book.title);

  it("assigns ids and finds by id", async () => {
    expect((await books.findOne(2))?.title).toBe("Emma");
    expect(await books.findOne(99)).toBeNull();
  });

  it("updates and deletes", async () => {
    const dune = (await books.findOne(1))!;
    await books.update({ ...dune, stock: 1 });
    expect((await books.findOne(1))?.stock).toBe(1);
    expect((await books.delete(1))?.title).toBe("Dune");
    expect(await books.delete(1)).toBeNull();
    expect(await books.update(dune)).toBeNull();
  });

  it("filters by ids", async () => {
    expect(await titles({ ids: [2, 1, 99] }, byTitle, all)).toEqual(["Dune", "Emma"]);
    expect(await titles({ ids: [] }, byTitle, all)).toEqual([]);
  });

  it("filters by books with a cover", async () => {
    await books.save(newBook({ title: "Ulysses", coverUrl: "https://example.com/1-M.jpg" }));
    expect(await titles({ hasCover: true }, byTitle, all)).toEqual(["Ulysses"]);
  });

  it("filters by genre, author and year range", async () => {
    expect(await titles({ genre: "romance" }, byTitle, all)).toEqual(["Emma"]);
    expect(await titles({ author: "Frank Herbert" }, byTitle, all)).toEqual(["Dune"]);
    expect(await titles({ yearFrom: 1900, yearTo: 1970 }, byTitle, all)).toEqual(["Dune"]);
  });

  it("searches title and author, ignoring case", async () => {
    expect(await titles({ q: "dun" }, byTitle, all)).toEqual(["Dune"]);
    expect(await titles({ q: "AUSTEN" }, byTitle, all)).toEqual(["Emma"]);
  });

  it("counts the books of each genre", async () => {
    await books.save(newBook({ genre: "romance" }));
    expect(await books.countByGenre()).toEqual([
      { genre: "fantasy", count: 1 },
      { genre: "romance", count: 2 },
      { genre: "science fiction", count: 1 },
    ]);
  });

  it("treats % and _ in a search as normal characters", async () => {
    await books.save(newBook({ title: "100% Wool" }));
    expect(await titles({ q: "0% w" }, byTitle, all)).toEqual(["100% Wool"]);
    expect(await titles({ q: "D_ne" }, byTitle, all)).toEqual([]);
  });

  it("saves many books and skips known ISBNs", async () => {
    const [a, b] = ["9780306406157", "0306406152"];
    expect(await books.saveAll([newBook({ isbn: a }), newBook({ isbn: a }), newBook(), newBook()])).toBe(3);
    expect(await books.saveAll([newBook({ isbn: a }), newBook({ isbn: b })])).toBe(1);
    expect(await books.saveAll([])).toBe(0);
    expect(await books.findAll()).toHaveLength(7);
  });

  it("breaks price ties by id", async () => {
    expect(await titles({}, { field: "price", direction: "asc" }, all)).toEqual(["Emma", "Beowulf", "Dune"]);
  });

  it("puts books without a year last in both directions", async () => {
    expect(await titles({}, { field: "year", direction: "asc" }, all)).toEqual(["Emma", "Dune", "Beowulf"]);
    expect(await titles({}, { field: "year", direction: "desc" }, all)).toEqual(["Dune", "Emma", "Beowulf"]);
  });

  describe("searchAfter", () => {
    /** Follows the cursors from the first page to the last one. */
    const readAll = async (filter: BookFilter, sort: BookSort, size: number) => {
      const found: Book[] = [];
      let after: Cursor | null = null;
      for (let pages = 0; pages < 50; pages++) {
        const page = await books.searchAfter(filter, sort, { after, size });
        expect(page.content.length).toBeLessThanOrEqual(size);
        found.push(...page.content);
        if (page.next === null) return found;
        after = page.next;
      }
      throw new Error("the cursors never reach the last page");
    };

    beforeEach(async () => {
      // Many equal prices and years, and several books without a year.
      await books.saveAll(
        Array.from({ length: 12 }, (_, i) =>
          newBook({ title: `Book ${i % 5}`, priceCents: 500 + (i % 3) * 100, year: i % 4 === 0 ? null : 1990 + (i % 3) }),
        ),
      );
    });

    const sorts = BOOK_SORT_FIELDS.flatMap((field) =>
      (["asc", "desc"] as const).map((direction): BookSort => ({ field, direction })),
    );

    it.each(sorts)("returns every book once, in the same order as search: %j", async (sort) => {
      const expected = (await books.search({}, sort, { page: 1, size: 100 })).content;
      expect(expected).toHaveLength(15);
      for (const size of [1, 2, 4, 15, 100]) {
        expect(await readAll({}, sort, size)).toEqual(expected);
      }
    });

    it("applies the filter to every page", async () => {
      const found = await readAll({ yearFrom: 1991 }, { field: "year", direction: "desc" }, 2);
      expect(found.map((book) => book.year)).toEqual([1992, 1992, 1992, 1991, 1991, 1991]);
    });

    it("does not repeat a book when another one is added before it", async () => {
      const sort: BookSort = { field: "price", direction: "asc" };
      const first = await books.searchAfter({}, sort, { after: null, size: 3 });
      await books.save(newBook({ priceCents: 1 }));
      const second = await books.searchAfter({}, sort, { after: first.next, size: 3 });
      const ids = [...first.content, ...second.content].map((book) => book.id);
      expect(new Set(ids).size).toBe(6);
    });

    it("returns an empty page when nothing matches", async () => {
      expect(await books.searchAfter({ q: "missing" }, byTitle, { after: null, size: 3 })).toEqual({ content: [], size: 3, next: null });
    });
  });

  it("pages results", async () => {
    const page = await books.findAllPaged({ page: 2, size: 2 });
    expect(page.content.map((book) => book.title)).toEqual(["Beowulf"]);
    expect(page.totalPages).toBe(2);
  });
});

describe("FileBookRepository", () => {
  it("keeps concurrent saves after reopening the file", async () => {
    const path = join(dir, "books.json");
    const first = new FileBookRepository(path);
    await Promise.all([1, 2, 3, 4, 5].map((n) => first.save(newBook({ title: `Book ${n}` }))));
    const reopened = new FileBookRepository(path);
    expect(await reopened.findAll()).toHaveLength(5);
    expect((await reopened.save(newBook())).id).toBe(6);
  });

  it("fails clearly on a corrupt file", async () => {
    const path = join(dir, "books.json");
    await writeFile(path, "{not json");
    await expect(new FileBookRepository(path).findAll()).rejects.toThrow(RepositoryError);
  });
});
