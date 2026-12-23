import { useCallback, useEffect, useState } from "react";
import type { Book } from "../../domain/Book";
import { fitToStock, MAX_LINES } from "./cart";
import { updateCart, useCart } from "./useCart";

/**
 * Loads the books in the cart. Prices and stock come from the server each time, so they are up
 * to date, and quantities that are higher than the stock are lowered.
 *
 * @returns the cart lines, their books by id, and what the page should show
 */
export function useCartBooks() {
  const lines = useCart();
  const [books, setBooks] = useState<Map<number, Book>>(new Map());
  const [adjusted, setAdjusted] = useState(false);
  const [failed, setFailed] = useState(false);

  const missing = (lines ?? [])
    .map((line) => line.bookId)
    .filter((id) => !books.has(id))
    .join(",");

  /** Takes over newer stock values, by book id, and fits the cart to them. */
  const applyStock = useCallback((stock: Map<number, number>) => {
    setBooks(
      (known) =>
        new Map([...known].map(([id, book]) => [id, { ...book, stock: stock.get(id) ?? book.stock }])),
    );
    if (updateCart((current) => fitToStock(current, stock))) setAdjusted(true);
  }, []);

  useEffect(() => {
    if (!missing || failed) return;
    const request = new AbortController();
    loadBooks(missing, request.signal).then(
      (loaded) => {
        const found = new Map(loaded.map((book) => [book.id, book]));
        setBooks((known) => new Map([...known, ...found]));
        const ids = missing.split(",").map(Number);
        applyStock(new Map(ids.map((id) => [id, found.get(id)?.stock ?? 0])));
      },
      () => {
        if (!request.signal.aborted) setFailed(true);
      },
    );
    return () => request.abort();
  }, [missing, failed, applyStock]);

  useEffect(
    () => () => {
      // Next.js keeps the state of pages that were left. Coming back must load the books again.
      setBooks(new Map());
      setAdjusted(false);
      setFailed(false);
    },
    [],
  );

  let status: "loading" | "failed" | "ready" = "ready";
  if (failed) status = "failed";
  else if (lines === null || missing) status = "loading";
  return {
    lines: lines ?? [],
    books,
    status,
    /** True if quantities had to be lowered. */
    adjusted,
    retry: () => setFailed(false),
    applyStock,
  };
}

async function loadBooks(ids: string, signal: AbortSignal): Promise<Book[]> {
  const response = await fetch(`/api/books?ids=${ids}&size=${MAX_LINES}`, { signal });
  if (!response.ok) throw new Error(`Loading the cart failed with status ${response.status}`);
  return (await response.json()).content;
}
