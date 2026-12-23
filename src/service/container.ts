import { loadConfig } from "../config/config";
import { RepositoryFactory } from "../config/RepositoryFactory";
import { BookValidator } from "../validators/BookValidator";
import { OrderValidator } from "../validators/OrderValidator";
import { BookService } from "./BookService";
import { OrderService } from "./OrderService";

/** Settings shared by the whole application. */
export const config = loadConfig();

/**
 * Next.js loads this file separately for pages and for API routes. The repositories are kept in
 * a global, so both see the same data and share the same database connections.
 */
const shared = globalThis as typeof globalThis & {
  bookstackRepositories?: ReturnType<typeof createRepositories>;
};
const { books, orders } = (shared.bookstackRepositories ??= createRepositories());

function createRepositories() {
  const factory = new RepositoryFactory(config);
  const books = factory.createBookRepository();
  return { books, orders: factory.createOrderRepository(books) };
}

/** The single BookService instance used by the pages and the API routes. */
export const bookService = new BookService(books, new BookValidator());

/** The single OrderService instance used by the pages and the API routes. */
export const orderService = new OrderService(orders, new OrderValidator());
