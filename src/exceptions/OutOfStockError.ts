import { AppError } from "./AppError";

/** Thrown when an order asks for more copies than there are (HTTP 409). */
export class OutOfStockError extends AppError {
  /** @param books the books that cannot be delivered, with the copies that are left */
  constructor(readonly books: { bookId: number; available: number }[]) {
    super("Some books do not have enough copies left", 409);
  }
}
