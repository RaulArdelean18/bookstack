import Image from "next/image";
import type { Book } from "../../domain/Book";

/** Text sizes for the drawn cover. The small one has no room for the author. */
const TEXT = {
  small: { title: "text-[0.625rem]", author: "hidden" },
  medium: { title: "text-sm", author: "text-[0.8125rem]" },
  large: { title: "text-2xl", author: "text-lg" },
};

interface BookCoverProps {
  book: Book;
  /** Set for covers visible without scrolling. */
  eager?: boolean;
  /** Large on the page of the book, small in the cart. */
  size?: keyof typeof TEXT;
}

/**
 * The cover of a book. Many books have no picture, so a cover that looks like an old
 * title page is always drawn, and the picture goes on top of it. If the picture is
 * missing or fails to load, the title page stays visible.
 */
export function BookCover({ book, eager = false, size = "medium" }: BookCoverProps) {
  return (
    <div
      aria-hidden="true"
      className={`relative aspect-[2/3] overflow-hidden rounded-xs bg-paper text-paper-ink ${size === "small" ? "p-1" : "p-2"} shadow-md`}
    >
      <div className={`flex h-full flex-col items-center justify-center gap-2.5 border-3 border-double border-paper-line text-center ${size === "small" ? "p-1" : "p-2"}`}>
        <p
          className={`line-clamp-5 max-w-full font-serif leading-snug break-words ${TEXT[size].title}`}
        >
          {book.title}
        </p>
        <span className="w-7 border-t border-paper-accent" />
        <p
          className={`line-clamp-2 max-w-full leading-tight font-medium break-words ${TEXT[size].author}`}
        >
          {book.author}
        </p>
      </div>
      {book.coverUrl && (
        // The pictures are already small, so they are not resized again.
        <Image
          // Open Library has every cover in medium (-M) and large (-L) size.
          src={size === "large" ? book.coverUrl.replace(/-M\.jpg$/, "-L.jpg") : book.coverUrl}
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
