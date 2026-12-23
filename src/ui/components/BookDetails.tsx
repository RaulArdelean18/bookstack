import Link from "next/link";
import { notFound } from "next/navigation";
import type { Book, RelatedBooks } from "../../domain/Book";
import { catalogHref, parseCatalogQuery } from "../catalog/catalogQuery";
import { formatPrice, plainText, stockNote } from "../catalog/format";
import { getBookPage } from "../catalog/getBookPage";
import { AddToCart } from "./AddToCart";
import { BookCard } from "./BookCard";
import { BookCover } from "./BookCover";
import { GRID } from "./Catalog";

const LAYOUT = "grid gap-8 md:grid-cols-[18.75rem_minmax(0,1fr)] md:gap-14";
const COVER = "mx-auto w-48 md:w-full";
const LINK = "underline underline-offset-4 hover:text-accent";
const ALL_BOOKS = parseCatalogQuery({});

/** Everything about one book, followed by related books. */
export async function BookDetails({ params }: { params: Promise<{ id: string }> }) {
  const page = await getBookPage((await params).id);
  if (!page) notFound();
  const { book, related } = page;

  return (
    <>
      <nav aria-label="Breadcrumb" className="mb-6 flex gap-2 text-muted">
        <Link href="/" className={LINK}>
          All books
        </Link>
        <span aria-hidden="true">/</span>
        <Link
          href={catalogHref(ALL_BOOKS, { genre: book.genre })}
          className={`${LINK} first-letter:uppercase`}
        >
          {book.genre}
        </Link>
      </nav>
      <article className={LAYOUT}>
        <div className={COVER}>
          <BookCover book={book} eager size="large" />
        </div>
        <div>
          <h1 className="font-serif text-3xl leading-tight text-balance break-words md:text-4xl">
            {book.title}
          </h1>
          <p className="mt-2 text-xl text-muted">
            by{" "}
            <Link
              href={catalogHref(ALL_BOOKS, { q: book.author })}
              className={`${LINK} text-foreground`}
            >
              {book.author}
            </Link>
          </p>
          <p className="mt-6 flex flex-wrap items-baseline gap-x-5">
            <span className="text-3xl font-bold text-accent">{formatPrice(book.priceCents)}</span>
            <span className="text-muted">{stockNote(book.stock) ?? "In stock"}</span>
          </p>
          {book.stock > 0 && <AddToCart bookId={book.id} stock={book.stock} />}
          {book.description && (
            <p className="mt-6 max-w-[62ch] text-lg leading-relaxed break-words whitespace-pre-line">
              {plainText(book.description)}
            </p>
          )}
          <Facts book={book} />
        </div>
      </article>
      <Related book={book} related={related} />
    </>
  );
}

function Facts({ book }: { book: Book }) {
  const facts = [
    ["Subject", book.genre],
    ["Publisher", book.publisher],
    ["Year", book.year],
    ["ISBN", book.isbn],
    ["Rating", book.rating === null ? null : `${book.rating.toFixed(1)} out of 5`],
  ];
  return (
    <dl className="mt-7 max-w-md">
      {facts.map(
        ([name, value]) =>
          value !== null && (
            <div key={name} className="flex items-baseline gap-1.5 py-1">
              <dt className="text-muted">{name}</dt>
              <span
                aria-hidden="true"
                className="min-w-5 flex-1 border-b-[1.5px] border-dotted border-muted/60"
              />
              <dd className="min-w-0 text-right break-words first-letter:uppercase">{value}</dd>
            </div>
          ),
      )}
    </dl>
  );
}

function Related({ book, related }: { book: Book; related: RelatedBooks }) {
  if (related.books.length === 0) return null;
  return (
    <section aria-labelledby="related" className="mt-16">
      <h2 id="related" className="mb-5 font-serif text-2xl">
        {related.sameAuthor ? `More by ${book.author}` : `More in ${book.genre}`}
      </h2>
      <ul className={GRID}>
        {related.books.map((other) => (
          <li key={other.id}>
            <BookCard book={other} heading="h3" />
          </li>
        ))}
      </ul>
    </section>
  );
}

/** Placeholder with the same shape as the page, shown until the book arrives. */
export function BookDetailsSkeleton() {
  return (
    <div>
      <p className="mb-6 text-muted">Loading book…</p>
      <div aria-hidden="true" className={`${LAYOUT} motion-safe:animate-pulse`}>
        <div className={COVER}>
          <div className="aspect-[2/3] rounded-xs bg-surface" />
        </div>
        <div className="space-y-4">
          <div className="h-10 max-w-md rounded-xs bg-surface" />
          <div className="h-6 max-w-52 rounded-xs bg-surface" />
          <div className="h-40 max-w-xl rounded-xs bg-surface" />
        </div>
      </div>
    </div>
  );
}
