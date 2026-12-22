import Image from "next/image";
import type { Book } from "../../domain/Book";

/**
 * The cover of a book. Many books have no picture, so a cover that looks like an old
 * title page is always drawn, and the picture goes on top of it. If the picture is
 * missing or fails to load, the title page stays visible.
 */
export function BookCover({ book, eager = false }: { book: Book; eager?: boolean }) {
  return (
    <div
      aria-hidden="true"
      className="relative aspect-[2/3] overflow-hidden rounded-xs bg-paper p-2 text-paper-ink shadow-md"
    >
      <div className="flex h-full flex-col items-center justify-center gap-2.5 border-3 border-double border-paper-line p-2 text-center">
        <p className="line-clamp-5 max-w-full font-serif text-sm leading-snug break-words">
          {book.title}
        </p>
        <span className="w-7 border-t border-paper-accent" />
        <p className="line-clamp-2 max-w-full text-[0.8125rem] leading-tight font-medium break-words">
          {book.author}
        </p>
      </div>
      {book.coverUrl && (
        // The pictures are already small, so they are not resized again.
        <Image
          src={book.coverUrl}
          alt=""
          fill
          unoptimized
          loading={eager ? "eager" : "lazy"}
          className="object-cover"
        />
      )}
    </div>
  );
}
