"use client";

import Link from "next/link";
import { useRef } from "react";
import type { Book } from "../../domain/Book";
import { type CartLine, countItems, setQuantity, totalCents } from "../cart/cart";
import { updateCart } from "../cart/useCart";
import { useCartBooks } from "../cart/useCartBooks";
import { formatNumber, formatPrice, stockNote } from "../catalog/format";
import { BookCover } from "./BookCover";
import { CartPlaceholder, StockNotice } from "./CartStates";
import { Total } from "./DottedList";
import { BUTTON, LINK, QUIET_LINK } from "./styles";

/** The cart: its books, their quantities and the total. */
export function Cart() {
  const { lines, books, status, adjusted, retry } = useCartBooks();
  const heading = useRef<HTMLHeadingElement>(null);

  function change(bookId: number, quantity: number) {
    updateCart((current) => setQuantity(current, bookId, quantity));
    // The button that was pressed is gone, so keyboard users continue from the title.
    if (quantity === 0) heading.current?.focus();
  }

  let content = <CartPlaceholder status={status} onRetry={retry} />;
  if (status === "ready" && lines.length > 0) {
    content = (
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_20rem] lg:items-start lg:gap-14">
        <ul>
          {lines.map((line) => (
            <Line
              key={line.bookId}
              book={books.get(line.bookId)!}
              quantity={line.quantity}
              onChange={(quantity) => change(line.bookId, quantity)}
            />
          ))}
        </ul>
        <Summary lines={lines} books={books} />
      </div>
    );
  }

  return (
    <>
      <h1 ref={heading} tabIndex={-1} className="mb-6 font-serif text-3xl outline-none">
        Your cart
      </h1>
      <StockNotice show={adjusted} />
      {content}
    </>
  );
}

interface LineProps {
  book: Book;
  quantity: number;
  onChange: (quantity: number) => void;
}

function Line({ book, quantity, onChange }: LineProps) {
  const note = stockNote(book.stock);
  const step = "size-10 text-xl disabled:opacity-35";
  return (
    <li className="grid grid-cols-[4.5rem_minmax(0,1fr)_auto] gap-4 border-t border-line py-5 sm:grid-cols-[5.75rem_minmax(0,1fr)_auto] sm:gap-6">
      <div>
        <BookCover book={book} size="small" />
      </div>
      <div>
        <h2 className="text-xl leading-snug font-bold break-words">
          <Link href={`/books/${book.id}`} className="hover:text-accent">
            {book.title}
          </Link>
        </h2>
        <p className="break-words text-muted">{book.author}</p>
        {note && <p className="text-muted">{note}</p>}
        <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-1">
          <div
            role="group"
            aria-label={`Copies of ${book.title}`}
            className="flex items-center rounded-xs border border-line"
          >
            <button
              type="button"
              aria-label="One less"
              disabled={quantity <= 1}
              onClick={() => onChange(quantity - 1)}
              className={step}
            >
              −
            </button>
            <span aria-live="polite" className="min-w-7 text-center tabular-nums">
              {quantity}
            </span>
            <button
              type="button"
              aria-label="One more"
              disabled={quantity >= book.stock}
              onClick={() => onChange(quantity + 1)}
              className={step}
            >
              +
            </button>
          </div>
          <button
            type="button"
            aria-label={`Remove ${book.title}`}
            onClick={() => onChange(0)}
            className={`h-10 ${QUIET_LINK}`}
          >
            Remove
          </button>
        </div>
      </div>
      <p className="text-xl font-bold text-accent tabular-nums">
        {formatPrice(book.priceCents * quantity)}
      </p>
    </li>
  );
}

function Summary({ lines, books }: { lines: CartLine[]; books: Map<number, Book> }) {
  const count = countItems(lines);
  const total = formatPrice(totalCents(lines, books));
  return (
    <section aria-labelledby="summary" className="rounded-xs border border-line p-6 lg:sticky lg:top-28">
      <h2 id="summary" className="mb-3 font-serif text-xl">
        Summary
      </h2>
      <p className="flex justify-between gap-4 pb-3">
        <span>
          {formatNumber(count)} {count === 1 ? "book" : "books"}
        </span>
        <span className="tabular-nums">{total}</span>
      </p>
      <Total>{total}</Total>
      <Link href="/checkout" className={`my-5 grid place-items-center ${BUTTON}`}>
        Checkout
      </Link>
      <Link href="/" className={LINK}>
        Keep browsing
      </Link>
    </section>
  );
}
