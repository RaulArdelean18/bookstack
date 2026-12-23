import type { BookRepository } from "../repository/BookRepository";
import { connect, type Database } from "../repository/db/connection";
import { DbBookRepository } from "../repository/db/DbBookRepository";
import { DbOrderRepository } from "../repository/db/DbOrderRepository";
import { FileBookRepository } from "../repository/file/FileBookRepository";
import { FileOrderRepository } from "../repository/file/FileOrderRepository";
import { InMemoryBookRepository } from "../repository/memory/InMemoryBookRepository";
import { InMemoryOrderRepository } from "../repository/memory/InMemoryOrderRepository";
import type { OrderRepository } from "../repository/OrderRepository";
import type { Config } from "./config";

/** Creates the repositories for the storage chosen in REPO_TYPE. */
export class RepositoryFactory {
  private db: Database | null = null;

  /** @param config the application settings */
  constructor(private readonly config: Config) {}

  /** @returns a book repository for the configured storage */
  createBookRepository(): BookRepository {
    switch (this.config.REPO_TYPE) {
      case "DATABASE":
        return new DbBookRepository(this.database());
      case "FILE":
        return new FileBookRepository(this.config.BOOKS_FILE);
      case "MEMORY":
        return new InMemoryBookRepository();
    }
  }

  /**
   * @param books the repository that holds the stock of the ordered books
   * @returns an order repository for the configured storage
   */
  createOrderRepository(books: BookRepository): OrderRepository {
    switch (this.config.REPO_TYPE) {
      case "DATABASE":
        return new DbOrderRepository(this.database());
      case "FILE":
        return new FileOrderRepository(this.config.ORDERS_FILE, books);
      case "MEMORY":
        return new InMemoryOrderRepository(books);
    }
  }

  /** Opens the database once, so all repositories share the same connections. */
  private database(): Database {
    // loadConfig guarantees the URL is set in this mode.
    this.db ??= connect(this.config.DATABASE_URL!).db;
    return this.db;
  }
}
