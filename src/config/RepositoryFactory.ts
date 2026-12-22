import type { BookRepository } from "../repository/BookRepository";
import { FileBookRepository } from "../repository/file/FileBookRepository";
import { InMemoryBookRepository } from "../repository/memory/InMemoryBookRepository";
import type { Config } from "./config";

/** Creates the repositories for the storage chosen in REPO_TYPE. */
export class RepositoryFactory {
  /** @param config the application settings */
  constructor(private readonly config: Config) {}

  /** @returns a book repository for the configured storage */
  createBookRepository(): BookRepository {
    switch (this.config.REPO_TYPE) {
      case "FILE":
        return new FileBookRepository(this.config.BOOKS_FILE);
      case "MEMORY":
        return new InMemoryBookRepository();
    }
  }
}
