"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useRef } from "react";
import type { GenreCount } from "../../domain/Book";
import { catalogHref, parseCatalogQuery } from "../catalog/catalogQuery";
import { formatNumber } from "../catalog/format";

/** Menu with every genre. Choosing one starts a new search but keeps the sort order. */
export function SubjectsMenu({ genres }: { genres: GenreCount[] }) {
  const { genre: current, sort } = parseCatalogQuery(Object.fromEntries(useSearchParams()));
  const query = { q: "", genre: "", sort, page: 1 };
  const total = genres.reduce((sum, { count }) => sum + count, 0);
  const menu = useRef<HTMLDetailsElement>(null);

  function close() {
    if (menu.current) menu.current.open = false;
  }

  useEffect(() => {
    function closeOutside(event: Event) {
      if (!menu.current?.contains(event.target as Node)) close();
    }
    function closeOnEscape(event: KeyboardEvent) {
      if (event.key !== "Escape" || !menu.current?.open) return;
      close();
      menu.current.querySelector("summary")?.focus();
    }
    document.addEventListener("pointerdown", closeOutside);
    document.addEventListener("focusin", closeOutside);
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.removeEventListener("pointerdown", closeOutside);
      document.removeEventListener("focusin", closeOutside);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, []);

  return (
    <details ref={menu} className="group">
      <summary className="flex h-11 cursor-pointer list-none items-center gap-2.5 rounded-xs border border-on-band/30 px-4 font-medium text-on-band select-none group-open:bg-background group-open:text-foreground [&::-webkit-details-marker]:hidden">
        Subjects
        <span
          aria-hidden="true"
          className="size-2 -translate-y-0.5 rotate-45 border-r-[1.5px] border-b-[1.5px] group-open:translate-y-0.5 group-open:rotate-225"
        />
      </summary>
      <nav
        aria-label="Subjects"
        className="absolute inset-x-0 top-full mt-[3px] max-h-[calc(100dvh-8rem)] overflow-y-auto border border-t-0 border-line bg-background px-5 py-4 shadow-xl sm:right-5 sm:left-auto sm:w-[36rem] sm:px-7 sm:py-5"
      >
        <ul className="columns-2 gap-x-6 sm:gap-x-12">
          {genres.map(({ genre, count }) => (
            <li key={genre} className="break-inside-avoid">
              <Link
                href={catalogHref(query, { genre })}
                aria-current={genre === current ? "true" : undefined}
                onClick={close}
                className="flex items-baseline gap-1.5 py-1.5 hover:text-accent aria-[current]:font-bold aria-[current]:text-accent"
              >
                <span className="first-letter:uppercase">{genre}</span>
                <span
                  aria-hidden="true"
                  className="flex-1 border-b-[1.5px] border-dotted border-muted/60"
                />
                <span className="font-normal text-muted tabular-nums">{formatNumber(count)}</span>
              </Link>
            </li>
          ))}
        </ul>
        <Link
          href={catalogHref(query)}
          onClick={close}
          className="mt-3 inline-block font-bold text-accent underline underline-offset-4"
        >
          All {formatNumber(total)} books
        </Link>
      </nav>
    </details>
  );
}
