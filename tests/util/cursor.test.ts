import { z } from "zod";
import { ValidationError } from "@/src/exceptions/ValidationError";
import { decodeCursor, encodeCursor } from "@/src/util/paging/cursor";

const encode = (value: unknown) => Buffer.from(JSON.stringify(value)).toString("base64url");

describe("cursor", () => {
  it.each(["Ștefan și “Dune”?&=", 1299, null])("decodes what it encoded: %p", (value) => {
    const cursor = { value, id: 7 };
    const text = encodeCursor(cursor, "x:asc");
    expect(text).toMatch(/^[\w-]+$/);
    expect(decodeCursor(text, "x:asc", z.union([z.string(), z.number(), z.null()]))).toEqual(cursor);
  });

  it.each([
    ["not base64 JSON", "!!!"],
    ["another sort order", encode(["price:desc", 100, 1])],
    ["the wrong value type", encode(["price:asc", "100", 1])],
    ["an invalid id", encode(["price:asc", 100, 0])],
    ["an id that is too large", encode(["price:asc", 100, 99999999999])],
    ["missing parts", encode(["price:asc", 100])],
  ])("rejects %s", (_name, text) => {
    expect(() => decodeCursor(text, "price:asc", z.number())).toThrow(ValidationError);
  });
});
