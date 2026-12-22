import { z } from "zod";
import type { BookSort } from "../../domain/Book";

/** The sort orders offered in the catalog, by their name in the URL. */
export const SORT_OPTIONS = {
  newest: { label: "Newest first", sort: { field: "year", direction: "desc" } },
  oldest: { label: "Oldest first", sort: { field: "year", direction: "asc" } },
  "price-low": { label: "Price: low to high", sort: { field: "price", direction: "asc" } },
  "price-high": { label: "Price: high to low", sort: { field: "price", direction: "desc" } },
  title: { label: "Title: A to Z", sort: { field: "title", direction: "asc" } },
} satisfies Record<string, { label: string; sort: BookSort }>;

export type SortOption = keyof typeof SORT_OPTIONS;

const SORT_NAMES = Object.keys(SORT_OPTIONS) as [SortOption, ...SortOption[]];
export const DEFAULT_SORT: SortOption = "newest";
export const MAX_QUERY_LENGTH = 200;
const MAX_PAGE = 1_000_000;

/** What the catalog page shows, as read from its URL. */
export interface CatalogQuery {
  q: string;
  genre: string;
  sort: SortOption;
  page: number;
}

const text = z
  .string()
  .transform((value) => value.replaceAll("\0", "").trim().slice(0, MAX_QUERY_LENGTH))
  .catch("");

const querySchema = z.object({
  q: text,
  genre: text,
  sort: z.enum(SORT_NAMES).catch(DEFAULT_SORT),
  page: z.coerce.number().int().min(1).max(MAX_PAGE).catch(1),
});

/**
 * Reads the catalog state from the URL. Unlike the API, a page should still open
 * when a parameter is wrong, so bad values fall back to the defaults.
 *
 * @param params the query parameters
 * @returns the catalog state
 */
export function parseCatalogQuery(
  params: Record<string, string | string[] | undefined>,
): CatalogQuery {
  const first = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value);
  return querySchema.parse({
    q: first(params.q),
    genre: first(params.genre),
    sort: first(params.sort),
    page: first(params.page),
  });
}

/**
 * Builds a link to the catalog. Changing anything except the page goes back to page 1.
 *
 * @param query the current state
 * @param changes what should be different
 * @returns the link, without the parameters that have their default value
 */
export function catalogHref(query: CatalogQuery, changes: Partial<CatalogQuery> = {}): string {
  const { q, genre, sort, page } = { ...query, page: 1, ...changes };
  const params = new URLSearchParams();
  if (q) params.set("q", q);
  if (genre) params.set("genre", genre);
  if (sort !== DEFAULT_SORT) params.set("sort", sort);
  if (page > 1) params.set("page", String(page));
  const search = params.toString();
  return search ? `/?${search}` : "/";
}
