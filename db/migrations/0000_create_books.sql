CREATE EXTENSION IF NOT EXISTS pg_trgm;--> statement-breakpoint
CREATE TABLE "books" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "books_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"isbn" text,
	"title" text NOT NULL,
	"author" text NOT NULL,
	"publisher" text,
	"year" integer,
	"genre" text NOT NULL,
	"description" text,
	"price_cents" integer NOT NULL,
	"stock" integer NOT NULL,
	"rating" double precision,
	"cover_url" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "books_isbn_unique" UNIQUE("isbn")
);
--> statement-breakpoint
CREATE INDEX "books_genre_idx" ON "books" USING btree ("genre");--> statement-breakpoint
CREATE INDEX "books_author_idx" ON "books" USING btree ("author");--> statement-breakpoint
CREATE INDEX "books_title_id_idx" ON "books" USING btree ("title","id");--> statement-breakpoint
CREATE INDEX "books_price_id_idx" ON "books" USING btree ("price_cents","id");--> statement-breakpoint
CREATE INDEX "books_year_id_idx" ON "books" USING btree ("year","id");--> statement-breakpoint
CREATE INDEX "books_search_idx" ON "books" USING gin ((title || ' ' || author) gin_trgm_ops);