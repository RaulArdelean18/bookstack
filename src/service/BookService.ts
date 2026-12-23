import type { Book, BookFilter, BookSort, GenreCount, NewBook, RelatedBooks } from "../domain/Book";
import { NotFoundError } from "../exceptions/NotFoundError";
import type { BookRepository } from "../repository/BookRepository";
import type { CursorPage } from "../util/paging/CursorPage";
import type { CursorPageable } from "../util/paging/CursorPageable";
import type { Page } from "../util/paging/Page";
import type { Pageable } from "../util/paging/Pageable";
import type { Validator } from "../validators/Validator";

const NEWEST_FIRST: BookSort = { field: "year", direction: "desc" };
/** How many books to choose the related ones from, since some are left out. */
const RELATED_CANDIDATES = 30;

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

  /**
   * Finds books to suggest next to a book: others by the same author or, if there are
   * none, books of the same genre from around the same year.
   *
   * @param book the book being viewed
   * @param limit the most books to return
   * @returns the suggestions, without other editions of the same book
   */
  async getRelatedBooks(book: Book, limit: number): Promise<RelatedBooks> {
    const byAuthor = await this.findCandidates({ author: book.author });
    const others = distinctTitles(byAuthor, book);
    if (others.length > 0) {
      const withCover = others.filter(({ coverUrl }) => coverUrl !== null);
      const withoutCover = others.filter(({ coverUrl }) => coverUrl === null);
      return { sameAuthor: true, books: [...withCover, ...withoutCover].slice(0, limit) };
    }
    const byGenre = await this.findCandidates({
      genre: book.genre,
      yearTo: book.year ?? undefined,
      hasCover: true,
    });
    return { sameAuthor: false, books: distinctTitles(byGenre, book).slice(0, limit) };
  }

  /** Loads the newest matching books. Uses a cursor page because the total is not needed. */
  private async findCandidates(filter: BookFilter): Promise<Book[]> {
    const pageable = { after: null, size: RELATED_CANDIDATES };
    return (await this.books.searchAfter(filter, NEWEST_FIRST, pageable)).content;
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

/** Keeps the first book with each title, leaving out the title of the viewed book. */
function distinctTitles(books: Book[], viewed: Book): Book[] {
  const seen = new Set([viewed.title.toLowerCase()]);
  return books.filter(({ title }) => {
    const key = title.toLowerCase();
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}
