import type { Customer, Order, PaymentMethod } from "../../domain/Order";

export const PAYMENT_LABELS: Record<PaymentMethod, string> = {
  delivery: "Pay on delivery",
  "test-card": "Test card",
};

export const STATUS_LABELS: Record<Order["status"], string> = {
  confirmed: "Confirmed",
  paid: "Paid",
};

const date = new Intl.DateTimeFormat("en-IE", { dateStyle: "long", timeZone: "Europe/Bucharest" });

/**
 * @param iso an ISO 8601 date and time
 * @returns the day as text, for example "23 December 2026"
 */
export function formatDate(iso: string): string {
  return date.format(new Date(iso));
}

/** @returns the name and address of a customer on one line */
export function address({ name, street, postalCode, city, country }: Customer): string {
  return `${name}, ${street}, ${postalCode} ${city}, ${country}`;
}
