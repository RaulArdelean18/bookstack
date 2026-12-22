import type { Book, BookFilter, BookSort, GenreCount, NewBook } from "../../domain/Book";
import type { CursorPage } from "../../util/paging/CursorPage";
import type { CursorPageable } from "../../util/paging/CursorPageable";
import { type Page, paginate } from "../../util/paging/Page";
import type { Pageable } from "../../util/paging/Pageable";
import type { BookRepository } from "../BookRepository";
import { countGenres, queryBooks, queryBooksAfter, skipKnownIsbns } from "../memory/bookQuery";
import { FileRepository } from "./FileRepository";

/** Keeps books in a JSON file. Used when REPO_TYPE is FILE. */
export class FileBookRepository extends FileRepository<Book> implements BookRepository {
  async search(filter: BookFilter, sort: BookSort, pageable: Pageable): Promise<Page<Book>> {
    return paginate(queryBooks(await this.findAll(), filter, sort), pageable);
  }

  async searchAfter(
    filter: BookFilter,
    sort: BookSort,
    pageable: CursorPageable,
  ): Promise<CursorPage<Book>> {
    return queryBooksAfter(await this.findAll(), filter, sort, pageable);
  }

  async countByGenre(): Promise<GenreCount[]> {
    return countGenres(await this.findAll());
  }

  async saveAll(books: NewBook[]): Promise<number> {
    const added = skipKnownIsbns(await this.findAll(), books);
    added.forEach((book) => this.insert(book));
    if (added.length > 0) await this.persist();
    return added.length;
  }
}
