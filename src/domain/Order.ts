import type { Entity } from "./Entity";

/** The most different books in one order. */
export const MAX_ORDER_LINES = 100;

/** Who receives the order, and where. */
export interface Customer {
  name: string;
  email: string;
  street: string;
  city: string;
  postalCode: string;
  country: string;
}

/** Test card is a simulated payment that always succeeds. */
export const PAYMENT_METHODS = ["delivery", "test-card"] as const;
export type PaymentMethod = (typeof PAYMENT_METHODS)[number];

/** An order as sent by the customer. It has no prices, because those come from the catalog. */
export interface NewOrder {
  /**
   * Random text chosen by the customer's browser. Sending the same code twice creates only
   * one order, and the code is also the secret part of the order's address.
   */
  code: string;
  customer: Customer;
  payment: PaymentMethod;
  lines: { bookId: number; quantity: number }[];
}

/** A book in an order. Title and price are copied, so later catalog changes do not affect it. */
export interface OrderItem {
  bookId: number;
  title: string;
  quantity: number;
  unitPriceCents: number;
}

/** An order that was placed. */
export interface Order extends Entity<number> {
  code: string;
  customer: Customer;
  payment: PaymentMethod;
  status: "confirmed" | "paid";
  /** In the order of the book ids. */
  items: OrderItem[];
  totalCents: number;
  /** ISO 8601 date and time. */
  createdAt: string;
}
