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
});
