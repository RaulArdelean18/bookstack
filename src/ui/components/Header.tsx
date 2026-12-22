import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { getGenres } from "../catalog/getGenres";
import { SearchBar } from "./SearchBar";
import { SubjectsMenu } from "./SubjectsMenu";

/** Top bar with the search and the subjects. Stays visible while scrolling. */
export function Header() {
  return (
    <header className="sticky top-0 z-10 border-b-3 border-double border-gilt bg-band">
      <div className="relative mx-auto flex max-w-7xl flex-wrap items-center gap-x-8 gap-y-2.5 px-5 py-3">
        <Link href="/" className="font-serif text-[1.75rem] leading-none text-gilt">
          Bookstack
        </Link>
        <div className="order-last w-full sm:order-none sm:w-auto sm:flex-1">
          <Suspense fallback={<div className="h-11" />}>
            <SearchBar />
          </Suspense>
        </div>
        <div className="ml-auto">
          <Suspense fallback={<div className="h-11 w-28" />}>
            <Subjects />
          </Suspense>
        </div>
      </div>
    </header>
  );
}

async function Subjects() {
  // The build must not need the database, so the genres are loaded on the first request.
  await connection();
  return <SubjectsMenu genres={await getGenres()} />;
}
