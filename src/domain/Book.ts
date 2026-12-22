import type { Entity } from "./Entity";

export interface Book extends Entity<number> {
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
  rating: number | null;
  coverUrl: string | null;
}

export type NewBook = Omit<Book, "id">;

export interface BookFilter {
  genre?: string;
  author?: string;
  yearFrom?: number;
  yearTo?: number;
  /** Matches title or author. */
  q?: string;
}

export const BOOK_SORT_FIELDS = ["title", "price", "year"] as const;
export type BookSortField = (typeof BOOK_SORT_FIELDS)[number];

export interface BookSort {
  field: BookSortField;
  direction: "asc" | "desc";
}
