import type { Book } from "../domain/Book";
import type { NewOrder, Order } from "../domain/Order";
import { OutOfStockError } from "../exceptions/OutOfStockError";

/** The fields of a book that an order needs. */
export type OrderedBook = Pick<Book, "id" | "title" | "priceCents" | "stock">;

/**
 * Checks the stock and works out the items, the total and the status of an order. Shared by
 * the order repositories, which call it while no other order can change the stock.
 *
 * @param order the order to place
 * @param books the current data of the ordered books
 * @returns the complete order, ready to be saved
 * @throws OutOfStockError if a book has too few copies or does not exist
 */
export function createOrder(
  { lines, ...order }: NewOrder,
  books: OrderedBook[],
): Omit<Order, "id"> {
  const byId = new Map(books.map((book) => [book.id, book]));
  const missing = lines
    .map(({ bookId, quantity }) => ({ bookId, quantity, available: byId.get(bookId)?.stock ?? 0 }))
    .filter(({ quantity, available }) => quantity > available)
    .map(({ bookId, available }) => ({ bookId, available }));
  if (missing.length > 0) throw new OutOfStockError(missing);

  const items = lines
    .map(({ bookId, quantity }) => {
      const { title, priceCents } = byId.get(bookId)!;
      return { bookId, title, quantity, unitPriceCents: priceCents };
    })
    .sort((a, b) => a.bookId - b.bookId);
  return {
    ...order,
    items,
    totalCents: items.reduce((sum, item) => sum + item.unitPriceCents * item.quantity, 0),
    status: order.payment === "test-card" ? "paid" : "confirmed",
    createdAt: new Date().toISOString(),
  };
}
