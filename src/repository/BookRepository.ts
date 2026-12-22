import type { Book, BookFilter, BookSort, GenreCount, NewBook } from "../domain/Book";
import type { CursorPage } from "../util/paging/CursorPage";
import type { CursorPageable } from "../util/paging/CursorPageable";
import type { Page } from "../util/paging/Page";
import type { Pageable } from "../util/paging/Pageable";
import type { PagingRepository } from "./PagingRepository";

/** Storage operations specific to books. */
export interface BookRepository extends PagingRepository<number, Book> {
  /**
   * Finds the books that match a filter.
   *
   * @param filter the search criteria; an empty filter matches every book
   * @param sort the order of the results
   * @param pageable the requested page
   * @returns one page of matching books
   */
  search(filter: BookFilter, sort: BookSort, pageable: Pageable): Promise<Page<Book>>;

  /**
   * Finds the matching books that come after a position (keyset pagination).
   * Gives the same order as search, but deep pages are as fast as the first one.
   *
   * @param filter the search criteria; an empty filter matches every book
   * @param sort the order of the results
   * @param pageable the position to continue from and the page size
   * @returns the next page of matching books
   */
  searchAfter(
    filter: BookFilter,
    sort: BookSort,
    pageable: CursorPageable,
  ): Promise<CursorPage<Book>>;

  /** @returns every genre that has books, in alphabetical order */
  countByGenre(): Promise<GenreCount[]>;

  /**
   * Saves many books at once, skipping those whose ISBN is already stored.
   *
   * @param books the books to save
   * @returns how many books were saved
   */
  saveAll(books: NewBook[]): Promise<number>;
}
