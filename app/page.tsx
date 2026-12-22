import { Suspense } from "react";
import { Catalog, CatalogSkeleton } from "@/src/ui/components/Catalog";

export default function CatalogPage({ searchParams }: PageProps<"/">) {
  return (
    <Suspense fallback={<CatalogSkeleton />}>
      <Catalog searchParams={searchParams} />
    </Suspense>
  );
}
