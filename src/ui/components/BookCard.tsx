import type { Book } from "../../domain/Book";
import { formatPrice } from "../catalog/format";
import { BookCover } from "./BookCover";

const LOW_STOCK = 3;

/** One book in the catalog grid. Set eager for books visible without scrolling. */
export function BookCard({ book, eager = false }: { book: Book; eager?: boolean }) {
  return (
    <article className="flex h-full flex-col gap-3">
      <BookCover book={book} eager={eager} />
      <div className="flex flex-1 flex-col">
        <h2 className="line-clamp-2 leading-snug font-bold break-words">{book.title}</h2>
        <p className="mt-0.5 flex gap-2 text-base text-muted">
          <span className="truncate">{book.author}</span>
          {book.year !== null && <span className="tabular-nums">{book.year}</span>}
        </p>
        <p className="mt-auto flex flex-wrap items-baseline gap-x-2 pt-2">
          <span className="font-bold text-accent tabular-nums">{formatPrice(book.priceCents)}</span>
          <StockNote stock={book.stock} />
        </p>
      </div>
    </article>
  );
}

function StockNote({ stock }: { stock: number }) {
  if (stock === 0) return <span className="text-base text-muted">Out of stock</span>;
  if (stock <= LOW_STOCK) return <span className="text-base text-muted">Only {stock} left</span>;
  return null;
}
