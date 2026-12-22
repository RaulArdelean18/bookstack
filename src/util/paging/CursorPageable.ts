/**
 * The position of one element in a sorted list: the value it is sorted by, plus
 * its id to tell apart elements with the same value.
 */
export interface Cursor {
  value: string | number | null;
  id: number;
}

/** A request for the elements that come right after a position. */
export interface CursorPageable {
  /** Last element of the previous page, or null for the first page. */
  after: Cursor | null;
  size: number;
}
