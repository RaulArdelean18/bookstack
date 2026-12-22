/**
 * Generates the fields Open Library does not have. The same key always gives the
 * same values, so running a script again does not change prices.
 *
 * @param key unique key of the book in Open Library
 * @returns a price between 7.99 and 31.99 and a stock between 0 and 39
 */
export function generatedFields(key: string): { priceCents: number; stock: number } {
  let hash = 0;
  for (const c of key) hash = (hash * 31 + c.charCodeAt(0)) >>> 0;
  return { priceCents: 799 + (hash % 25) * 100, stock: hash % 40 };
}
