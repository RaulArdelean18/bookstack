import { GraphQLError } from "graphql";
import { createSchema, createYoga } from "graphql-yoga";
import { AppError } from "../../../exceptions/AppError";
import type { BookService } from "../../../service/BookService";
import { createResolvers, type GraphQLContext } from "./resolvers";
import { typeDefs } from "./typeDefs";

/**
 * Creates the handler for the GraphQL endpoint. In a browser, the same address shows GraphiQL,
 * a page for trying out queries.
 *
 * @param books the catalog service
 * @param defaultPageSize page size used when the request does not set one
 * @returns a function that answers a request
 */
export function createGraphQLHandler(books: BookService, defaultPageSize: number) {
  const yoga = createYoga({
    schema: createSchema<GraphQLContext>({
      typeDefs,
      resolvers: createResolvers(books, defaultPageSize),
    }),
    context: (): GraphQLContext => ({ loads: 0 }),
    graphqlEndpoint: "/api/graphql",
    graphiql: { title: "Bookstack GraphQL", defaultQuery: EXAMPLE },
    // Like the REST API, only pages of this site can call it from a browser.
    cors: false,
    // Next.js expects its own Response class.
    fetchAPI: { Response },
    maskedErrors: { maskError },
  });
  return (request: Request): Promise<Response> | Response => yoga.fetch(request);
}

const EXAMPLE = `{
  books(first: 5, genre: "fantasy", sort: YEAR, direction: DESC) {
    edges {
      node {
        title
        author
        priceCents
      }
    }
    pageInfo {
      hasNextPage
      endCursor
    }
  }
}
`;

/** Explains errors caused by the request. Details of the others stay in the server log. */
function maskError(error: unknown): Error {
  const { originalError, nodes, path } = error instanceof GraphQLError ? error : new GraphQLError("");
  // Without an original error, GraphQL itself refused the query, for example for a typo.
  if (error instanceof GraphQLError && !originalError) return error;
  if (originalError instanceof AppError && originalError.status < 500) {
    const extensions = { code: "BAD_USER_INPUT" };
    return new GraphQLError(originalError.message, { nodes, path, extensions });
  }
  console.error(originalError ?? error);
  const extensions = { code: "INTERNAL_SERVER_ERROR" };
  return new GraphQLError("Internal server error", { nodes, path, extensions });
}
