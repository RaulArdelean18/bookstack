import { sql } from "drizzle-orm";
import { doublePrecision, index, integer, pgTable, text, timestamp } from "drizzle-orm/pg-core";

/** The books table. */
export const books = pgTable(
  "books",
  {
    id: integer().primaryKey().generatedAlwaysAsIdentity(),
    // UNIQUE also lets the import skip books that are already stored.
    isbn: text().unique(),
    title: text().notNull(),
    author: text().notNull(),
    publisher: text(),
    year: integer(),
    genre: text().notNull(),
    description: text(),
    priceCents: integer("price_cents").notNull(),
    stock: integer().notNull(),
    rating: doublePrecision(),
    coverUrl: text("cover_url"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index("books_genre_idx").on(table.genre),
    index("books_author_idx").on(table.author),
    // The id makes the order unique, so pages never overlap.
    index("books_title_id_idx").on(table.title, table.id),
    index("books_price_id_idx").on(table.priceCents, table.id),
    index("books_year_id_idx").on(table.year, table.id),
    // Trigram index: makes "contains" searches fast. Needs the pg_trgm extension.
    index("books_search_idx").using("gin", sql`(title || ' ' || author) gin_trgm_ops`),
  ],
);
