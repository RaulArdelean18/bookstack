import type { Book, BookFilter, BookSort, NewBook } from "../domain/Book";
import { NotFoundError } from "../exceptions/NotFoundError";
import type { BookRepository } from "../repository/BookRepository";
import type { Page } from "../util/paging/Page";
import type { Pageable } from "../util/paging/Pageable";
import type { Validator } from "../validators/Validator";

export class BookService {
  constructor(
    private readonly books: BookRepository,
    private readonly validator: Validator<NewBook>,
  ) {}

  async getBook(id: number): Promise<Book> {
    const book = await this.books.findOne(id);
    if (!book) throw new NotFoundError("Book", id);
    return book;
  }

  searchBooks(filter: BookFilter, sort: BookSort, pageable: Pageable): Promise<Page<Book>> {
    return this.books.search(filter, sort, pageable);
  }

  async addBook(book: NewBook): Promise<Book> {
    this.validator.validate(book);
    return this.books.save(book);
  }
}
