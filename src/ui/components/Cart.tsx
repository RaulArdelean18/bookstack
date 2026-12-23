"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import type { Book } from "../../domain/Book";
import {
  type CartLine,
  countItems,
  fitToStock,
  MAX_LINES,
  setQuantity,
  totalCents,
} from "../cart/cart";
import { updateCart, useCart } from "../cart/useCart";
import { formatNumber, formatPrice, stockNote } from "../catalog/format";
import { BookCover } from "./BookCover";

const BOX = "rounded-xs bg-surface px-6 py-16 text-center";
const LINK = "font-bold text-accent underline underline-offset-4";

/** The cart. Prices and stock are loaded again each time, so they are up to date. */
export function Cart() {
  const lines = useCart();
  const [books, setBooks] = useState<Map<number, Book>>(new Map());
  const [adjusted, setAdjusted] = useState(false);
  const [failed, setFailed] = useState(false);
  const heading = useRef<HTMLHeadingElement>(null);

  const missing = (lines ?? [])
    .map((line) => line.bookId)
    .filter((id) => !books.has(id))
    .join(",");

  useEffect(() => {
    if (!missing || failed) return;
    const request = new AbortController();
    loadBooks(missing, request.signal).then(
      (loaded) => {
        const found = new Map(loaded.map((book) => [book.id, book]));
        const stock = new Map(
          missing.split(",").map((id) => [Number(id), found.get(Number(id))?.stock ?? 0]),
        );
        setBooks((known) => new Map([...known, ...found]));
        if (updateCart((current) => fitToStock(current, stock))) setAdjusted(true);
      },
      () => {
        if (!request.signal.aborted) setFailed(true);
      },
    );
    return () => request.abort();
  }, [missing, failed]);

  function change(bookId: number, quantity: number) {
    updateCart((current) => setQuantity(current, bookId, quantity));
    // The button that was pressed is gone, so keyboard users continue from the title.
    if (quantity === 0) heading.current?.focus();
  }

  let content;
  if (failed) {
    content = (
      <div className={BOX}>
        <p>The books could not be loaded.</p>
        <button type="button" onClick={() => setFailed(false)} className={`mt-3 ${LINK}`}>
          Try again
        </button>
      </div>
    );
  } else if (lines === null || missing) {
    content = <p className="py-16 text-muted">Loading your cart…</p>;
  } else if (lines.length === 0) {
    content = (
      <div className={BOX}>
        <p>Your cart is empty.</p>
        <Link href="/" className={`mt-3 inline-block ${LINK}`}>
          Browse all books
        </Link>
      </div>
    );
  } else {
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
      <div role="status">
        {adjusted && (
          <p className="mb-6 rounded-xs bg-surface px-4 py-3">
            Some books have fewer copies left than you chose, so your cart was updated.
          </p>
        )}
      </div>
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
            className="h-10 text-muted underline underline-offset-4 hover:text-accent"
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
      <p className="flex justify-between gap-4 border-t border-line pt-3 text-xl font-bold">
        <span>Total</span>
        <span className="tabular-nums">{total}</span>
      </p>
      <Link href="/" className={`mt-5 inline-block ${LINK}`}>
        Keep browsing
      </Link>
    </section>
  );
}

async function loadBooks(ids: string, signal: AbortSignal): Promise<Book[]> {
  const response = await fetch(`/api/books?ids=${ids}&size=${MAX_LINES}`, { signal });
  if (!response.ok) throw new Error(`Loading the cart failed with status ${response.status}`);
  return (await response.json()).content;
}
