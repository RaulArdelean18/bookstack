import { connection } from "next/server";
import { bookService, config } from "@/src/service/container";
import { BookController } from "@/src/ui/api/bookController";

const controller = new BookController(bookService, config.PAGE_SIZE);

export async function GET(request: Request) {
  // Results depend on the query string, so this route must not be prerendered at build time.
  await connection();
  return controller.list(request);
}
