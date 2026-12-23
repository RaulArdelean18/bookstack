import {
  countItems,
  fitToStock,
  MAX_LINES,
  parseCart,
  quantityOf,
  setQuantity,
  totalCents,
} from "@/src/ui/cart/cart";
import { newBook } from "../fixtures";

const cart = [
  { bookId: 1, quantity: 2 },
  { bookId: 2, quantity: 1 },
];

describe("parseCart", () => {
  it("reads a saved cart", () => {
    expect(parseCart(JSON.stringify(cart))).toEqual(cart);
  });
  it.each(["", "{", "null", '[{"bookId":1,"quantity":0}]', '[{"bookId":"1","quantity":1}]'])(
    "starts with an empty cart when the saved text is %j",
    (json) => {
      expect(parseCart(json)).toEqual([]);
    },
  );
});

describe("setQuantity", () => {
  it("adds, changes and removes books", () => {
    expect(setQuantity(cart, 3, 1)).toEqual([...cart, { bookId: 3, quantity: 1 }]);
    expect(quantityOf(setQuantity(cart, 1, 5), 1)).toBe(5);
    expect(setQuantity(cart, 1, 0)).toEqual([{ bookId: 2, quantity: 1 }]);
  });
  it("does not add a book to a full cart", () => {
    const full = Array.from({ length: MAX_LINES }, (_, i) => ({ bookId: i + 1, quantity: 1 }));
    expect(setQuantity(full, MAX_LINES + 1, 1)).toBe(full);
    expect(quantityOf(setQuantity(full, 1, 2), 1)).toBe(2);
  });
});

describe("fitToStock", () => {
  it("lowers quantities and removes sold out books", () => {
    expect(fitToStock(cart, new Map([[1, 1], [2, 0]]))).toEqual([{ bookId: 1, quantity: 1 }]);
  });
  it("returns the same cart when there is enough stock", () => {
    expect(fitToStock(cart, new Map([[1, 2]]))).toBe(cart);
  });
});

it("counts copies and adds up prices", () => {
  const books = new Map([
    [1, { ...newBook({ priceCents: 1099 }), id: 1 }],
    [2, { ...newBook({ priceCents: 500 }), id: 2 }],
  ]);
  expect(countItems(cart)).toBe(3);
  expect(totalCents(cart, books)).toBe(2698);
  expect(totalCents([], books)).toBe(0);
});
