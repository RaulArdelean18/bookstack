import { z } from "zod";
import type { Book } from "../../domain/Book";
import { MAX_ORDER_LINES } from "../../domain/Order";

/** The most different books in a cart, so that it always fits in one order. */
export const MAX_LINES = MAX_ORDER_LINES;

/** A book in the cart. Price and stock are not kept, because they can change. */
export interface CartLine {
  bookId: number;
  quantity: number;
}

const cartSchema = z
  .array(z.object({ bookId: z.int().positive(), quantity: z.int().positive() }))
  .max(MAX_LINES);

/**
 * Reads a saved cart.
 *
 * @param json the saved text
 * @returns the lines, or an empty cart if the text is missing or damaged
 */
export function parseCart(json: string): CartLine[] {
  try {
    return cartSchema.parse(JSON.parse(json));
  } catch {
    return [];
  }
}

/** @returns how many copies of a book are in the cart */
export function quantityOf(lines: CartLine[], bookId: number): number {
  return lines.find((line) => line.bookId === bookId)?.quantity ?? 0;
}

/** @returns how many copies are in the cart, counting every book */
export function countItems(lines: CartLine[]): number {
  return lines.reduce((sum, { quantity }) => sum + quantity, 0);
}

/**
 * Changes how many copies of a book are in the cart.
 *
 * @param lines the cart
 * @param bookId the book
 * @param quantity the new number of copies; 0 removes the book
 * @returns the new cart
 */
export function setQuantity(lines: CartLine[], bookId: number, quantity: number): CartLine[] {
  if (quantity <= 0) return lines.filter((line) => line.bookId !== bookId);
  if (quantityOf(lines, bookId) === 0) {
    return lines.length < MAX_LINES ? [...lines, { bookId, quantity }] : lines;
  }
  return lines.map((line) => (line.bookId === bookId ? { bookId, quantity } : line));
}

/**
 * Lowers quantities that are higher than the stock and removes books that are sold out.
 *
 * @param lines the cart
 * @param stock the stock of each checked book, by id; other books stay as they are
 * @returns the new cart, or the same array if nothing had to change
 */
export function fitToStock(lines: CartLine[], stock: Map<number, number>): CartLine[] {
  const available = ({ bookId, quantity }: CartLine) =>
    Math.min(quantity, stock.get(bookId) ?? quantity);
  if (lines.every((line) => available(line) === line.quantity)) return lines;
  return lines
    .map((line) => ({ ...line, quantity: available(line) }))
    .filter(({ quantity }) => quantity > 0);
}

/**
 * Adds up the prices. Books that are not loaded yet are skipped.
 *
 * @param lines the cart
 * @param books the books in the cart, by id
 * @returns the total in cents
 */
export function totalCents(lines: CartLine[], books: Map<number, Book>): number {
  return lines.reduce(
    (sum, { bookId, quantity }) => sum + (books.get(bookId)?.priceCents ?? 0) * quantity,
    0,
  );
}
