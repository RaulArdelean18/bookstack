import { NotFoundError } from "@/src/exceptions/NotFoundError";
import { ValidationError } from "@/src/exceptions/ValidationError";
import { InMemoryBookRepository } from "@/src/repository/memory/InMemoryBookRepository";
import { BookService } from "@/src/service/BookService";
import { BookValidator } from "@/src/validators/BookValidator";
import { newBook } from "../fixtures";

describe("BookService", () => {
  let repository: InMemoryBookRepository;
  let service: BookService;
  beforeEach(() => {
    repository = new InMemoryBookRepository();
    service = new BookService(repository, new BookValidator());
  });

  it("returns a saved book", async () => {
    const { id } = await service.addBook(newBook({ title: "Dune" }));
    expect((await service.getBook(id)).title).toBe("Dune");
  });
  it("throws when the book does not exist", async () => {
    await expect(service.getBook(1)).rejects.toThrow(NotFoundError);
  });
  it("does not save an invalid book", async () => {
    await expect(service.addBook(newBook({ isbn: "123" }))).rejects.toThrow(ValidationError);
    expect(await repository.findAll()).toEqual([]);
  });

  describe("getRelatedBooks", () => {
    const coverUrl = "https://example.com/1-M.jpg";
    const related = async (id: number, limit = 6) => {
      const { sameAuthor, books } = await service.getRelatedBooks(await service.getBook(id), limit);
      return { sameAuthor, titles: books.map((book) => book.title) };
    };

    it("suggests the author's other books, those with a cover first", async () => {
      const { id } = await repository.save(newBook({ title: "Dune" }));
      await repository.save(newBook({ title: "No cover", year: 2010 }));
      await repository.save(newBook({ title: "Older", year: 1990, coverUrl }));
      await repository.save(newBook({ title: "Newer", year: 2005, coverUrl }));
      expect(await related(id)).toEqual({ sameAuthor: true, titles: ["Newer", "Older", "No cover"] });
      expect((await related(id, 1)).titles).toEqual(["Newer"]);
    });
    it("leaves out other editions of the same book", async () => {
      const { id } = await repository.save(newBook({ title: "Dune" }));
      await repository.save(newBook({ title: "DUNE", year: 2010 }));
      await repository.save(newBook({ title: "Heretics", year: 2004 }));
      await repository.save(newBook({ title: "Heretics", year: 2003 }));
      expect((await related(id)).titles).toEqual(["Heretics"]);
    });
    it("suggests books of the same genre when the author has no others", async () => {
      const { id } = await repository.save(newBook({ title: "Dune", author: "Frank Herbert" }));
      await repository.save(newBook({ title: "Same year", coverUrl }));
      await repository.save(newBook({ title: "Later", year: 2020, coverUrl }));
      await repository.save(newBook({ title: "No cover" }));
      await repository.save(newBook({ title: "Other genre", genre: "history", coverUrl }));
      expect(await related(id)).toEqual({ sameAuthor: false, titles: ["Same year"] });
    });
  });
});
