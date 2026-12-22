"use client";

import { useRouter } from "next/navigation";
import {
  type CatalogQuery,
  catalogHref,
  SORT_OPTIONS,
  type SortOption,
} from "../catalog/catalogQuery";

/** Changes the order of the catalog. */
export function SortSelect({ query }: { query: CatalogQuery }) {
  const router = useRouter();
  return (
    <label className="flex items-center gap-2">
      <span className="text-muted">Sort by</span>
      <select
        value={query.sort}
        onChange={(event) =>
          router.push(catalogHref(query, { sort: event.target.value as SortOption }))
        }
        className="h-11 rounded-xs border border-line bg-background px-2"
      >
        {Object.entries(SORT_OPTIONS).map(([name, { label }]) => (
          <option key={name} value={name}>
            {label}
          </option>
        ))}
      </select>
    </label>
  );
}
