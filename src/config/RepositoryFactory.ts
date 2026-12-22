import type { BookRepository } from "../repository/BookRepository";
import { FileBookRepository } from "../repository/file/FileBookRepository";
import { InMemoryBookRepository } from "../repository/memory/InMemoryBookRepository";
import type { Config } from "./config";

export class RepositoryFactory {
  constructor(private readonly config: Config) {}

  createBookRepository(): BookRepository {
    switch (this.config.REPO_TYPE) {
      case "FILE":
        return new FileBookRepository(this.config.BOOKS_FILE);
      case "MEMORY":
        return new InMemoryBookRepository();
    }
  }
}
