import { ValidationError } from "../../exceptions/ValidationError";
import type { OrderService } from "../../service/OrderService";
import { orderSchema } from "../../validators/OrderValidator";
import { toErrorResponse } from "./errorHandler";
import { parse } from "./parse";

/** Handles the order endpoints: validates the request, calls the service and returns JSON. */
export class OrderController {
  /**
   * @param orders the order service
   * @param onStockChange called with the ids of the books whose stock went down
   */
  constructor(
    private readonly orders: OrderService,
    private readonly onStockChange: (bookIds: number[]) => void = () => {},
  ) {}

  /**
   * Handles POST /api/orders.
   *
   * @param request the request; its JSON body is the order
   * @returns the placed order with status 201, status 400 if the request is invalid, or status
   *   409 with the copies that are left if there are not enough
   */
  async create(request: Request): Promise<Response> {
    try {
      const body = await request.json().catch(() => {
        throw new ValidationError(["body: must be JSON"]);
      });
      const order = await this.orders.placeOrder(parse(orderSchema, body, "body"));
      this.onStockChange(order.items.map(({ bookId }) => bookId));
      return Response.json(order, { status: 201 });
    } catch (error) {
      return toErrorResponse(error);
    }
  }

  /**
   * Handles GET /api/orders/:code.
   *
   * @param code the code from the URL
   * @returns the order, or status 404 if it does not exist
   */
  async get(code: string): Promise<Response> {
    try {
      return Response.json(await this.orders.getOrder(code));
    } catch (error) {
      return toErrorResponse(error);
    }
  }
}
