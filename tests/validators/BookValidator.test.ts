import { ValidationError } from "@/src/exceptions/ValidationError";
import { BookValidator } from "@/src/validators/BookValidator";
import { isValidIsbn } from "@/src/validators/isbn";
import { newBook } from "../fixtures";

describe("isValidIsbn", () => {
  it.each(["9780306406157", "0306406152", "080442957X"])("accepts %s", (isbn) => {
    expect(isValidIsbn(isbn)).toBe(true);
  });
  it.each(["9780306406158", "0306406153", "123", "", "978030640615X"])("rejects %p", (isbn) => {
    expect(isValidIsbn(isbn)).toBe(false);
  });
});

describe("BookValidator", () => {
  const validator = new BookValidator();

  it("accepts a valid book", () => {
    expect(() => validator.validate(newBook())).not.toThrow();
  });

  it("reports every invalid field", () => {
    try {
      validator.validate(newBook({ title: " ", priceCents: 0, stock: -1 }));
      throw new Error("expected a ValidationError");
    } catch (error) {
      expect(error).toBeInstanceOf(ValidationError);
      const fields = (error as ValidationError).issues.map((issue) => issue.split(":")[0]);
      expect(fields).toEqual(["title", "priceCents", "stock"]);
    }
  });
});
