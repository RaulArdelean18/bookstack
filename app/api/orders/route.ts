import { revalidateTag } from "next/cache";
import { orderService } from "@/src/service/container";
import { OrderController } from "@/src/ui/api/orderController";
import { bookTag } from "@/src/ui/catalog/getBookPage";

const controller = new OrderController(orderService, (bookIds) => {
  // The cached book pages show the stock, so they must be loaded again.
  bookIds.forEach((id) => revalidateTag(bookTag(id), { expire: 0 }));
});

/** POST /api/orders: places an order. */
export async function POST(request: Request) {
  return controller.create(request);
}
