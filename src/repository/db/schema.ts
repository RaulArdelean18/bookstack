import { sql } from "drizzle-orm";
import {
  check,
  doublePrecision,
  index,
  integer,
  pgTable,
  primaryKey,
  text,
  timestamp,
} from "drizzle-orm/pg-core";
import type { Order } from "../../domain/Order";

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
    // Last line of defence against selling more copies than there are.
    check("books_stock_check", sql`${table.stock} >= 0`),
  ],
);

/** The orders table. */
export const orders = pgTable("orders", {
  id: integer().primaryKey().generatedAlwaysAsIdentity(),
  // UNIQUE makes sure that sending an order twice cannot save it twice.
  code: text().notNull().unique(),
  name: text().notNull(),
  email: text().notNull(),
  street: text().notNull(),
  city: text().notNull(),
  postalCode: text("postal_code").notNull(),
  country: text().notNull(),
  payment: text().$type<Order["payment"]>().notNull(),
  status: text().$type<Order["status"]>().notNull(),
  totalCents: integer("total_cents").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull(),
});

/** The books in each order. */
export const orderItems = pgTable(
  "order_items",
  {
    orderId: integer("order_id")
      .notNull()
      .references(() => orders.id, { onDelete: "cascade" }),
    bookId: integer("book_id")
      .notNull()
      .references(() => books.id),
    title: text().notNull(),
    quantity: integer().notNull(),
    unitPriceCents: integer("unit_price_cents").notNull(),
  },
  (table) => [primaryKey({ columns: [table.orderId, table.bookId] })],
);
