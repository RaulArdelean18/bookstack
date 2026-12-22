import type { NewBook } from "@/src/domain/Book";

/**
 * Creates a valid book for tests.
 *
 * @param overrides fields that should differ from the defaults
 * @returns the book
 */
export function newBook(overrides: Partial<NewBook> = {}): NewBook {
  return {
    isbn: "9780306406157",
    title: "Test Book",
    author: "Test Author",
    publisher: null,
    year: 2000,
    genre: "fantasy",
    description: null,
    priceCents: 1000,
    stock: 5,
    rating: 4,
    coverUrl: null,
    ...overrides,
  };
}
