import type { NewBook } from "@/src/domain/Book";
import type { NewOrder } from "@/src/domain/Order";

/**
 * Creates a valid book for tests.
 *
 * @param overrides fields that should differ from the defaults
 * @returns the book
 */
export function newBook(overrides: Partial<NewBook> = {}): NewBook {
  return {
    isbn: null,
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

/**
 * Creates a valid order for tests.
 *
 * @param overrides fields that should differ from the defaults
 * @returns the order
 */
export function newOrder(overrides: Partial<NewOrder> = {}): NewOrder {
  return {
    code: "a".repeat(32),
    customer: {
      name: "Ana Popescu",
      email: "ana@example.com",
      street: "Strada Lungă 10",
      city: "Cluj-Napoca",
      postalCode: "400114",
      country: "Romania",
    },
    payment: "delivery",
    lines: [{ bookId: 1, quantity: 1 }],
    ...overrides,
  };
}
