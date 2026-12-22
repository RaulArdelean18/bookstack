"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useTransition } from "react";
import { catalogHref, MAX_QUERY_LENGTH, parseCatalogQuery } from "../catalog/catalogQuery";

const DELAY_MS = 300;

/** Searches by title or author while the user types, after a short pause. */
export function SearchBar() {
  const router = useRouter();
  const query = parseCatalogQuery(Object.fromEntries(useSearchParams()));
  const [isPending, startTransition] = useTransition();
  const input = useRef<HTMLInputElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const lastSearch = useRef(query.q);

  // The search can also change from outside, for example with the Back button.
  useEffect(() => {
    if (input.current && query.q !== lastSearch.current) {
      clearTimeout(timer.current);
      input.current.value = query.q;
      lastSearch.current = query.q;
    }
  }, [query.q]);

  useEffect(() => () => clearTimeout(timer.current), []);

  function search(text: string) {
    clearTimeout(timer.current);
    const q = text.trim();
    if (q === lastSearch.current) return;
    lastSearch.current = q;
    startTransition(() => router.replace(catalogHref(query, { q }), { scroll: false }));
  }

  return (
    <form
      role="search"
      action="/"
      className="w-full"
      onSubmit={(event) => {
        event.preventDefault();
        search(input.current?.value ?? "");
      }}
    >
      <input
        ref={input}
        type="search"
        name="q"
        aria-label="Search by title or author"
        placeholder="Search by title or author"
        defaultValue={query.q}
        maxLength={MAX_QUERY_LENGTH}
        autoComplete="off"
        onChange={(event) => {
          const text = event.target.value;
          clearTimeout(timer.current);
          timer.current = setTimeout(() => search(text), DELAY_MS);
        }}
        className="h-11 w-full rounded-xs border border-line bg-background px-4 placeholder:text-muted"
      />
      <span role="status" className="sr-only">
        {isPending ? "Searching" : ""}
      </span>
    </form>
  );
}
