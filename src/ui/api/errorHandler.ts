import { AppError } from "../../exceptions/AppError";
import { ValidationError } from "../../exceptions/ValidationError";

export function toErrorResponse(error: unknown): Response {
  if (error instanceof ValidationError) {
    return Response.json({ error: "Validation failed", issues: error.issues }, { status: error.status });
  }
  if (error instanceof AppError && error.status < 500) {
    return Response.json({ error: error.message }, { status: error.status });
  }
  // Details of unexpected errors stay in the server log.
  console.error(error);
  return Response.json({ error: "Internal server error" }, { status: 500 });
}
