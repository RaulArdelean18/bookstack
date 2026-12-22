import type { Book, BookFilter, BookSort } from "../../domain/Book";
import { type Page, paginate } from "../../util/paging/Page";
import type { Pageable } from "../../util/paging/Pageable";
import type { BookRepository } from "../BookRepository";
import { queryBooks } from "../memory/bookQuery";
import { FileRepository } from "./FileRepository";

/** Keeps books in a JSON file. Used when REPO_TYPE is FILE. */
export class FileBookRepository extends FileRepository<Book> implements BookRepository {
  async search(filter: BookFilter, sort: BookSort, pageable: Pageable): Promise<Page<Book>> {
    return paginate(queryBooks(await this.findAll(), filter, sort), pageable);
  }
}
