import { loadConfig } from "../config/config";
import { RepositoryFactory } from "../config/RepositoryFactory";
import { BookValidator } from "../validators/BookValidator";
import { OrderValidator } from "../validators/OrderValidator";
import { BookService } from "./BookService";
import { OrderService } from "./OrderService";

/** Settings shared by the whole application. */
export const config = loadConfig();

const repositories = new RepositoryFactory(config);
const books = repositories.createBookRepository();

/** The single BookService instance used by the pages and the API routes. */
export const bookService = new BookService(books, new BookValidator());

/** The single OrderService instance used by the pages and the API routes. */
export const orderService = new OrderService(
  repositories.createOrderRepository(books),
  new OrderValidator(),
);
