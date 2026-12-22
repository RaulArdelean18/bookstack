import { bookService, config } from "@/src/service/container";
import { BookController } from "@/src/ui/api/bookController";

const controller = new BookController(bookService, config.PAGE_SIZE);

/** GET /api/books/:id: returns one book. */
export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  return controller.get((await params).id);
}
