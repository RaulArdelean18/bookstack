import { AppError } from "./AppError";

/** Thrown when the underlying storage fails (HTTP 500). */
export class RepositoryError extends AppError {
  /**
   * @param message description of the failure
   * @param cause the original error
   */
  constructor(message: string, cause?: unknown) {
    super(message, 500, { cause });
  }
}
