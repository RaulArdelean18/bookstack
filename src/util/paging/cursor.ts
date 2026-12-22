import { z } from "zod";
import { ValidationError } from "../../exceptions/ValidationError";
import type { Cursor } from "./CursorPageable";

/**
 * Turns a position into text that is safe to use in a URL.
 *
 * @param cursor the position
 * @param order name of the sort order the position belongs to, for example "price:asc"
 * @returns the encoded cursor
 */
export function encodeCursor(cursor: Cursor, order: string): string {
  return Buffer.from(JSON.stringify([order, cursor.value, cursor.id])).toString("base64url");
}

/**
 * Reads a cursor received from a client. It may have been changed, so everything is checked.
 *
 * @param text the encoded cursor
 * @param order the sort order of the current request
 * @param valueSchema the values allowed for this sort order
 * @returns the position
 * @throws ValidationError if the cursor is malformed or belongs to another sort order
 */
export function decodeCursor(
  text: string,
  order: string,
  valueSchema: z.ZodType<Cursor["value"]>,
): Cursor {
  const schema = z.tuple([z.literal(order), valueSchema, z.int32().positive()]);
  const result = schema.safeParse(parseJson(Buffer.from(text, "base64url").toString("utf8")));
  if (!result.success) {
    throw new ValidationError(["cursor: invalid, or created for a different sort order"]);
  }
  return { value: result.data[1], id: result.data[2] };
}

function parseJson(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    return undefined;
  }
}
