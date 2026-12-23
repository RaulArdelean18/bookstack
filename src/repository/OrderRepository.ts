import type { NewOrder, Order } from "../domain/Order";

/** Storage operations for orders. */
export interface OrderRepository {
  /**
   * Saves an order and takes its books out of stock. Both happen or neither does, even when
   * several customers order the same book at the same time.
   *
   * @param order the order to place
   * @returns the saved order, or the existing one if the code was already used
   * @throws OutOfStockError if there are not enough copies of every book
   */
  place(order: NewOrder): Promise<Order>;

  /**
   * Finds an order by its code.
   *
   * @param code the code chosen when the order was placed
   * @returns the order, or null if it does not exist
   */
  findByCode(code: string): Promise<Order | null>;
}
