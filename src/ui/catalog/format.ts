const price = new Intl.NumberFormat("en-IE", { style: "currency", currency: "EUR" });
const integer = new Intl.NumberFormat("en-IE");

/**
 * @param cents a price in cents
 * @returns the price as text, for example "€12.99"
 */
export function formatPrice(cents: number): string {
  return price.format(cents / 100);
}

/**
 * @param value a whole number
 * @returns the number with thousands separators
 */
export function formatNumber(value: number): string {
  return integer.format(value);
}
