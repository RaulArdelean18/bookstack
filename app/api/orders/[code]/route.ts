import { orderService } from "@/src/service/container";
import { OrderController } from "@/src/ui/api/orderController";

const controller = new OrderController(orderService);

/** GET /api/orders/:code: returns one order. */
export async function GET(_request: Request, { params }: { params: Promise<{ code: string }> }) {
  return controller.get((await params).code);
}
