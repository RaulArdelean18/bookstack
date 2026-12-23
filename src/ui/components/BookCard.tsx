import Link from "next/link";
import type { Book } from "../../domain/Book";
import { formatPrice, stockNote } from "../catalog/format";
import { BookCover } from "./BookCover";

interface BookCardProps {
  book: Book;
  /** Set for books visible without scrolling, so their cover loads right away. */
  eager?: boolean;
  /** The heading level that fits the page. */
  heading?: "h2" | "h3";
}

/** One book in a grid. The whole card links to the page of the book. */
export function BookCard({ book, eager = false, heading: Heading = "h2" }: BookCardProps) {
  const note = stockNote(book.stock);
  return (
    <article className="group relative flex h-full flex-col gap-3">
      <BookCover book={book} eager={eager} />
      <div className="flex flex-1 flex-col">
        <Heading className="line-clamp-2 leading-snug font-bold break-words group-hover:text-accent">
          <Link href={`/books/${book.id}`} className="after:absolute after:inset-0">
            {book.title}
          </Link>
        </Heading>
        <p className="mt-0.5 flex gap-2 text-base text-muted">
          <span className="truncate">{book.author}</span>
          {book.year !== null && <span className="tabular-nums">{book.year}</span>}
        </p>
        <p className="mt-auto flex flex-wrap items-baseline gap-x-2 pt-2">
          <span className="font-bold text-accent tabular-nums">{formatPrice(book.priceCents)}</span>
          {note && <span className="text-base text-muted">{note}</span>}
        </p>
      </div>
    </article>
  );
}
