import type { Book, BookFilter, BookSort } from "../domain/Book";
import type { Page } from "../util/paging/Page";
import type { Pageable } from "../util/paging/Pageable";
import type { PagingRepository } from "./PagingRepository";

export interface BookRepository extends PagingRepository<number, Book> {
  search(filter: BookFilter, sort: BookSort, pageable: Pageable): Promise<Page<Book>>;
}
