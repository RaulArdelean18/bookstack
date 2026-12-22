import { AppError } from "./AppError";

export class RepositoryError extends AppError {
  constructor(message: string, cause?: unknown) {
    super(message, 500, { cause });
  }
}
