import { AppError } from "../../exceptions/AppError";
import { RepositoryError } from "../../exceptions/RepositoryError";

/**
 * Runs a query and turns database failures into a RepositoryError.
 *
 * @param action what the query does, for the error message
 * @param query the query to run
 * @returns the result of the query
 */
export async function run<T>(action: string, query: () => Promise<T>): Promise<T> {
  try {
    return await query();
  } catch (error) {
    // Business errors, such as a sold out book, are not database failures.
    if (error instanceof AppError) throw error;
    throw new RepositoryError(`Could not ${action}`, error);
  }
}
