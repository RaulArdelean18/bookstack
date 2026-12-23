import { AppError } from "../../exceptions/AppError";
import { OutOfStockError } from "../../exceptions/OutOfStockError";
import { ValidationError } from "../../exceptions/ValidationError";

/**
 * Converts an error into a JSON response. Unexpected errors are logged and their details are not sent to the client.
 *
 * @param error the error that was caught
 * @returns a response with the matching HTTP status
 */
export function toErrorResponse(error: unknown): Response {
  if (error instanceof ValidationError) {
    return Response.json({ error: "Validation failed", issues: error.issues }, { status: error.status });
  }
  if (error instanceof OutOfStockError) {
    return Response.json({ error: error.message, books: error.books }, { status: error.status });
  }
  if (error instanceof AppError && error.status < 500) {
    return Response.json({ error: error.message }, { status: error.status });
  }
  // Details of unexpected errors stay in the server log.
  console.error(error);
  return Response.json({ error: "Internal server error" }, { status: 500 });
}
