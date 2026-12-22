import type { Book, BookFilter, BookSort, GenreCount, NewBook } from "../domain/Book";
import { NotFoundError } from "../exceptions/NotFoundError";
import type { BookRepository } from "../repository/BookRepository";
import type { CursorPage } from "../util/paging/CursorPage";
import type { CursorPageable } from "../util/paging/CursorPageable";
import type { Page } from "../util/paging/Page";
import type { Pageable } from "../util/paging/Pageable";
import type { Validator } from "../validators/Validator";

/** Catalog operations. The UI layer calls this class and never uses a repository directly. */
export class BookService {
  /**
   * @param books where the books are stored
   * @param validator rules a new book must respect
   */
  constructor(
    private readonly books: BookRepository,
    private readonly validator: Validator<NewBook>,
  ) {}

  /**
   * Finds a book by id.
   *
   * @param id id of the book
   * @returns the book
   * @throws NotFoundError if the book does not exist
   */
  async getBook(id: number): Promise<Book> {
    const book = await this.books.findOne(id);
    if (!book) throw new NotFoundError("Book", id);
    return book;
  }

  /**
   * Searches the catalog.
   *
   * @param filter the search criteria
   * @param sort the order of the results
   * @param pageable the requested page
   * @returns one page of matching books
   */
  searchBooks(filter: BookFilter, sort: BookSort, pageable: Pageable): Promise<Page<Book>> {
    return this.books.search(filter, sort, pageable);
  }

  /**
   * Searches the catalog, continuing after a position instead of using page numbers.
   *
   * @param filter the search criteria
   * @param sort the order of the results
   * @param pageable the position to continue from and the page size
   * @returns the next page of matching books
   */
  searchBooksAfter(
    filter: BookFilter,
    sort: BookSort,
    pageable: CursorPageable,
  ): Promise<CursorPage<Book>> {
    return this.books.searchAfter(filter, sort, pageable);
  }

  /** @returns every genre that has books, with the number of books */
  getGenres(): Promise<GenreCount[]> {
    return this.books.countByGenre();
  }

  /**
   * Validates and saves a new book.
   *
   * @param book the book to add
   * @returns the saved book, including its id
   * @throws ValidationError if the book is invalid
   */
  async addBook(book: NewBook): Promise<Book> {
    this.validator.validate(book);
    return this.books.save(book);
  }
}
