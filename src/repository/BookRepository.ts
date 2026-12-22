import type { Book, BookFilter, BookSort } from "../domain/Book";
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
}
