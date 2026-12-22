import { loadConfig } from "../config/config";
import { RepositoryFactory } from "../config/RepositoryFactory";
import { BookValidator } from "../validators/BookValidator";
import { BookService } from "./BookService";

/** Settings shared by the whole application. */
export const config = loadConfig();

const repositories = new RepositoryFactory(config);

/** The single BookService instance used by the pages and the API routes. */
export const bookService = new BookService(repositories.createBookRepository(), new BookValidator());
