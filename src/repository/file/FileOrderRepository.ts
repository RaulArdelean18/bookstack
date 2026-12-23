import type { NewOrder, Order } from "../../domain/Order";
import type { BookRepository } from "../BookRepository";
import type { OrderRepository } from "../OrderRepository";
import { OrderPlacer } from "../memory/OrderPlacer";
import { FileRepository } from "./FileRepository";

/** Keeps orders in a JSON file. Used when REPO_TYPE is FILE. */
export class FileOrderRepository extends FileRepository<Order> implements OrderRepository {
  private readonly placer: OrderPlacer;

  /**
   * @param path path of the JSON file
   * @param books where the stock is kept
   */
  constructor(path: string, books: BookRepository) {
    super(path);
    this.placer = new OrderPlacer(books, this);
  }

  place(order: NewOrder): Promise<Order> {
    return this.placer.place(order);
  }

  async findByCode(code: string): Promise<Order | null> {
    return (await this.findAll()).find((order) => order.code === code) ?? null;
  }
}
