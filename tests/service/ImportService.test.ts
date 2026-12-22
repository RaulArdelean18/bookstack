import { Readable } from "node:stream";
import { InMemoryBookRepository } from "@/src/repository/memory/InMemoryBookRepository";
import { ImportService } from "@/src/service/ImportService";
import { BookValidator } from "@/src/validators/BookValidator";

const HEADER = "isbn,title,author,publisher,year,genre,description,priceCents,stock,rating,coverUrl\n";

describe("ImportService", () => {
  let repository: InMemoryBookRepository;
  const importCsv = (...rows: string[]) =>
    new ImportService(repository, new BookValidator()).importBooks(
      Readable.from([HEADER + rows.join("\n")]),
    );
  beforeEach(() => { repository = new InMemoryBookRepository(); });

  it("imports quoted text and empty optional fields", async () => {
    await importCsv('9780306406157,"Dune, ""Deluxe""",Frank Herbert,,1965,science fiction,"two\nlines",1500,3,,');
    expect(await repository.findOne(1)).toEqual({
      id: 1, isbn: "9780306406157", title: 'Dune, "Deluxe"', author: "Frank Herbert", publisher: null,
      year: 1965, genre: "science fiction", description: "two\nlines", priceCents: 1500, stock: 3,
      rating: null, coverUrl: null,
    });
  });

  it("skips invalid rows and duplicates, and reports them", async () => {
    const report = await importCsv(
      "9780306406157,A,Author,,2000,fiction,,1000,1,,",
      "123,B,Author,,2000,fiction,,1000,1,,",
      ",C,Author,,abc,fiction,,,1,,",
      "9780306406157,D,Author,,2000,fiction,,1000,1,,",
    );
    expect(report).toMatchObject({ read: 4, saved: 1, duplicates: 1, invalid: 2 });
    expect(report.errors.map((error) => error.row)).toEqual([2, 3]);
    expect(report.errors[1].issues.map((issue) => issue.split(":")[0])).toEqual(["year", "priceCents"]);
  });

  it("saves in batches, including the last partial one", async () => {
    const saveAll = jest.spyOn(repository, "saveAll");
    const rows = Array.from({ length: 2500 }, (_, i) => `,Book ${i},Author,,2000,fiction,,1000,1,,`);
    expect((await importCsv(...rows)).saved).toBe(2500);
    expect(saveAll.mock.calls.map(([books]) => books.length)).toEqual([1000, 1000, 500]);
  });

  it("stops when the database fails", async () => {
    jest.spyOn(repository, "saveAll").mockRejectedValue(new Error("connection lost"));
    await expect(importCsv(",A,Author,,2000,fiction,,1000,1,,")).rejects.toThrow("connection lost");
  });
});
