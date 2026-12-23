import type { NewOrder, Order } from "../domain/Order";
import { NotFoundError } from "../exceptions/NotFoundError";
import type { OrderRepository } from "../repository/OrderRepository";
import type { Validator } from "../validators/Validator";

/** Order operations. The UI layer calls this class and never uses a repository directly. */
export class OrderService {
  /**
   * @param orders where the orders are stored
   * @param validator rules a new order must respect
   */
  constructor(
    private readonly orders: OrderRepository,
    private readonly validator: Validator<NewOrder>,
  ) {}

  /**
   * Places an order. The total is calculated from the prices in the catalog.
   *
   * @param order the order to place
   * @returns the placed order
   * @throws ValidationError if the order is invalid
   * @throws OutOfStockError if there are not enough copies of every book
   */
  async placeOrder(order: NewOrder): Promise<Order> {
    this.validator.validate(order);
    return this.orders.place(order);
  }

  /**
   * Finds an order by its code.
   *
   * @param code the code of the order
   * @returns the order
   * @throws NotFoundError if the order does not exist
   */
  async getOrder(code: string): Promise<Order> {
    const order = await this.orders.findByCode(code);
    if (!order) throw new NotFoundError("Order", code);
    return order;
  }
}
