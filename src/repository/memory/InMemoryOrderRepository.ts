import type { NewOrder, Order } from "../../domain/Order";
import type { BookRepository } from "../BookRepository";
import type { OrderRepository } from "../OrderRepository";
import { InMemoryRepository } from "./InMemoryRepository";
import { OrderPlacer } from "./OrderPlacer";

/** Keeps orders in memory. Used in tests and when REPO_TYPE is MEMORY. */
export class InMemoryOrderRepository extends InMemoryRepository<Order> implements OrderRepository {
  private readonly placer: OrderPlacer;

  /** @param books where the stock is kept */
  constructor(books: BookRepository) {
    super();
    this.placer = new OrderPlacer(books, this);
  }

  place(order: NewOrder): Promise<Order> {
    return this.placer.place(order);
  }

  async findByCode(code: string): Promise<Order | null> {
    return (await this.findAll()).find((order) => order.code === code) ?? null;
  }
}
