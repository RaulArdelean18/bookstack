"use client";

/** Shown when a page cannot load, for example when the database is down. */
export default function ErrorPage({ retry }: { retry: () => void }) {
  return (
    <div className="rounded-md bg-surface px-6 py-16 text-center">
      <h2 className="font-serif text-xl">The books could not be loaded</h2>
      <button
        type="button"
        onClick={() => retry()}
        className="mt-4 h-11 rounded-md bg-accent px-5 font-bold text-background"
      >
        Try again
      </button>
    </div>
  );
}
