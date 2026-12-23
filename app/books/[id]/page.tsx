import type { Metadata } from "next";
import { Suspense } from "react";
import { getBookPage } from "@/src/ui/catalog/getBookPage";
import { BookDetails, BookDetailsSkeleton } from "@/src/ui/components/BookDetails";

export async function generateMetadata({ params }: PageProps<"/books/[id]">): Promise<Metadata> {
  const page = await getBookPage((await params).id);
  if (!page) return { title: "Page not found | Bookstack" };
  const { title, author } = page.book;
  return { title: `${title} | Bookstack`, description: `${title} by ${author}.` };
}

export default function BookPage({ params }: PageProps<"/books/[id]">) {
  return (
    <Suspense fallback={<BookDetailsSkeleton />}>
      <BookDetails params={params} />
    </Suspense>
  );
}
