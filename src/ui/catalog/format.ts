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

const LOW_STOCK = 3;

/**
 * @param stock how many copies are left
 * @returns a note for the customer, or null when there are enough copies
 */
export function stockNote(stock: number): string | null {
  if (stock === 0) return "Out of stock";
  return stock <= LOW_STOCK ? `Only ${stock} left` : null;
}

/**
 * Removes the HTML tags that some descriptions contain.
 *
 * @param description the description as stored
 * @returns the plain text
 */
export function plainText(description: string): string {
  return description.replace(/<\/?[a-z][^<>]*>/gi, "").trim();
}
