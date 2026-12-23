import Link from "next/link";

/** Shown for unknown addresses and for books that do not exist. */
export default function NotFoundPage() {
  return (
    <div className="rounded-xs bg-surface px-6 py-16 text-center">
      <h1 className="font-serif text-xl">This page does not exist</h1>
      <Link
        href="/"
        className="mt-3 inline-block font-bold text-accent underline underline-offset-4"
      >
        Show all books
      </Link>
    </div>
  );
}
