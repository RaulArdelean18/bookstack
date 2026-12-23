import type { Entity } from "./Entity";

/** A book in the catalog. Fields that the data source may not provide are nullable. */
export interface Book extends Entity<number> {
  /** ISBN-10 or ISBN-13, without dashes. */
  isbn: string | null;
  title: string;
  author: string;
  publisher: string | null;
  year: number | null;
  genre: string;
  description: string | null;
  /** Price in cents, so totals never suffer from float rounding. */
  priceCents: number;
  stock: number;
  /** Average rating from 0 to 5. */
  rating: number | null;
  coverUrl: string | null;
}

/** A book that has not been saved yet, so it has no id. */
export type NewBook = Omit<Book, "id">;

/** A genre and how many books it has. */
export interface GenreCount {
  genre: string;
  count: number;
}

/** Books to suggest next to another book. */
export interface RelatedBooks {
  /** True if they have the same author, false if they only share the genre. */
  sameAuthor: boolean;
  books: Book[];
}

/** Search criteria. A book must match every criterion that is set. */
export interface BookFilter {
  genre?: string;
  author?: string;
  yearFrom?: number;
  yearTo?: number;
  /** Matches title or author. */
  q?: string;
  /** When true, only books with a cover picture match. */
  hasCover?: boolean;
  /** Only books with one of these ids match. */
  ids?: number[];
}

/** Fields the catalog can be sorted by. */
export const BOOK_SORT_FIELDS = ["title", "price", "year"] as const;
export type BookSortField = (typeof BOOK_SORT_FIELDS)[number];

/** Sort field and direction. */
export interface BookSort {
  field: BookSortField;
  direction: "asc" | "desc";
}
