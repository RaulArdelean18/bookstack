import { bookService, config } from "@/src/service/container";
import { createGraphQLHandler } from "@/src/ui/api/graphql/createGraphQLHandler";

const handle = createGraphQLHandler(bookService, config.PAGE_SIZE);

/** GET /api/graphql: answers a query from the URL, or shows GraphiQL in a browser. */
export async function GET(request: Request) {
  return handle(request);
}

/** POST /api/graphql: answers a query. */
export async function POST(request: Request) {
  return handle(request);
}
