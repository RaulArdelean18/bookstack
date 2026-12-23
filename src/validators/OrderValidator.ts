import { z } from "zod";
import { MAX_ORDER_LINES, type NewOrder, PAYMENT_METHODS } from "../domain/Order";
import { ValidationError } from "../exceptions/ValidationError";
import type { Validator } from "./Validator";

const MAX_INTEGER = 2_147_483_647; // largest value of a Postgres integer

/** One line of text. The message is shown under the field when it is empty. */
const line = (max: number, message: string) =>
  z
    .string()
    .trim()
    .min(1, message)
    .max(max, `Use at most ${max} characters.`)
    .refine((value) => !/\p{Cc}/u.test(value), "Remove the special characters.");

/** Rules for the customer's details. The checkout form uses them too. */
export const customerSchema = z.object({
  name: line(100, "Enter your name."),
  email: z.string().trim().max(254).pipe(z.email("Enter an email like ana@example.com.")),
  street: line(200, "Enter the street and number."),
  city: line(100, "Enter the city."),
  postalCode: line(20, "Enter the postal code."),
  country: line(100, "Enter the country."),
});

/** Rules for a whole order. */
export const orderSchema = z.object({
  code: z.string().regex(/^[0-9a-f]{32}$/, "must be 32 hexadecimal digits"),
  customer: customerSchema,
  payment: z.enum(PAYMENT_METHODS),
  lines: z
    .array(
      z.object({
        bookId: z.int().positive().max(MAX_INTEGER),
        quantity: z.int().positive().max(MAX_INTEGER),
      }),
    )
    .min(1)
    .max(MAX_ORDER_LINES)
    .refine(
      (lines) => new Set(lines.map(({ bookId }) => bookId)).size === lines.length,
      "must not contain the same book twice",
    ),
});

/** Validates orders before they are placed. */
export class OrderValidator implements Validator<NewOrder> {
  /**
   * Checks every field and reports all problems at once.
   *
   * @param order the order to check
   * @throws ValidationError if at least one field is invalid
   */
  validate(order: NewOrder): void {
    const result = orderSchema.safeParse(order);
    if (!result.success) {
      throw new ValidationError(
        result.error.issues.map((issue) => `${issue.path.join(".")}: ${issue.message}`),
      );
    }
  }
}
