import { loadConfig } from "../config/config";
import { RepositoryFactory } from "../config/RepositoryFactory";
import { BookValidator } from "../validators/BookValidator";
import { BookService } from "./BookService";

export const config = loadConfig();

const repositories = new RepositoryFactory(config);

export const bookService = new BookService(repositories.createBookRepository(), new BookValidator());
