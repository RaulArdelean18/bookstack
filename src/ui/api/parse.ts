import type { z } from "zod";
import { ValidationError } from "../../exceptions/ValidationError";

/**
 * Validates a value from the request.
 *
 * @param schema the expected shape
 * @param value the raw value
 * @param name name to show in errors when the value is not an object
 * @returns the parsed value
 * @throws ValidationError if the value does not match the schema
 */
export function parse<T>(schema: z.ZodType<T>, value: unknown, name = ""): T {
  const result = schema.safeParse(value);
  if (result.success) return result.data;
  throw new ValidationError(
    result.error.issues.map((issue) => `${issue.path.join(".") || name}: ${issue.message}`),
  );
}
