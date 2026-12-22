import type { Book, BookFilter, BookSort } from "../../domain/Book";
import { type Page, paginate } from "../../util/paging/Page";
import type { Pageable } from "../../util/paging/Pageable";
import type { BookRepository } from "../BookRepository";
import { queryBooks } from "./bookQuery";
import { InMemoryRepository } from "./InMemoryRepository";

/** Keeps books in memory. Used in tests and when REPO_TYPE is MEMORY. */
export class InMemoryBookRepository extends InMemoryRepository<Book> implements BookRepository {
  async search(filter: BookFilter, sort: BookSort, pageable: Pageable): Promise<Page<Book>> {
    return paginate(queryBooks(await this.findAll(), filter, sort), pageable);
  }
}
