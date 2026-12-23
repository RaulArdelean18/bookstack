import type { NewOrder, Order } from "../../domain/Order";
import type { BookRepository } from "../BookRepository";
import { createOrder } from "../createOrder";

/** Where a placed order is kept. */
interface OrderStore {
  findByCode(code: string): Promise<Order | null>;
  save(order: Omit<Order, "id">): Promise<Order>;
}

/**
 * Places orders for the repositories that do not have transactions. Orders are handled one at
 * a time, so two customers cannot buy the same copy.
 */
export class OrderPlacer {
  private last: Promise<unknown> = Promise.resolve();

  /**
   * @param books where the stock is kept
   * @param orders where the orders are saved
   */
  constructor(
    private readonly books: BookRepository,
    private readonly orders: OrderStore,
  ) {}

  /** Waits for the orders that came before, then places this one. */
  place(order: NewOrder): Promise<Order> {
    const placed = this.last.then(() => this.placeNow(order));
    this.last = placed.catch(() => undefined);
    return placed;
  }

  private async placeNow(order: NewOrder): Promise<Order> {
    const existing = await this.orders.findByCode(order.code);
    if (existing) return existing;
    const found = await Promise.all(order.lines.map(({ bookId }) => this.books.findOne(bookId)));
    const books = found.filter((book) => book !== null);
    const created = createOrder(order, books);
    for (const { bookId, quantity } of created.items) {
      const book = books.find(({ id }) => id === bookId)!;
      await this.books.update({ ...book, stock: book.stock - quantity });
    }
    return this.orders.save(created);
  }
}
