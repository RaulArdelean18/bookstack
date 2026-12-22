import { z } from "zod";
import type { NewBook } from "../domain/Book";
import { ValidationError } from "../exceptions/ValidationError";
import { isValidIsbn } from "./isbn";
import type { Validator } from "./Validator";

const bookSchema = z.object({
  isbn: z.string().refine(isValidIsbn, "invalid ISBN").nullable(),
  title: z.string().trim().min(1).max(500),
  author: z.string().trim().min(1).max(300),
  publisher: z.string().nullable(),
  year: z.number().int().min(0).max(new Date().getFullYear() + 1).nullable(),
  genre: z.string().trim().min(1),
  description: z.string().nullable(),
  priceCents: z.number().int().positive(),
  stock: z.number().int().nonnegative(),
  rating: z.number().min(0).max(5).nullable(),
  coverUrl: z.url().nullable(),
});

/** Validates books before they are saved. */
export class BookValidator implements Validator<NewBook> {
  /**
   * Checks every field and reports all problems at once.
   *
   * @param book the book to check
   * @throws ValidationError if at least one field is invalid
   */
  validate(book: NewBook): void {
    const result = bookSchema.safeParse(book);
    if (!result.success) {
      throw new ValidationError(
        result.error.issues.map((issue) => `${issue.path.join(".")}: ${issue.message}`),
      );
    }
  }
}
