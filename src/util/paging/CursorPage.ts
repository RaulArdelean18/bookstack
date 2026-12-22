import type { Cursor } from "./CursorPageable";

/**
 * One page of results, plus the position where the next page starts. Unlike Page,
 * it has no totals, because counting every match is slow on large tables.
 *
 * @typeParam T type of the elements
 */
export interface CursorPage<T> {
  content: T[];
  size: number;
  /** Position of the last element, or null when there are no more pages. */
  next: Cursor | null;
}

/**
 * Builds a page from a query that asked for one element more than the page size.
 * The extra element only shows that another page exists.
 *
 * @param rows at most size + 1 elements, already sorted
 * @param size the page size
 * @param toCursor returns the position of an element
 * @returns the page, without the extra element
 */
export function createCursorPage<T>(
  rows: T[],
  size: number,
  toCursor: (element: T) => Cursor,
): CursorPage<T> {
  const content = rows.slice(0, size);
  return { content, size, next: rows.length > size ? toCursor(content[size - 1]) : null };
}
