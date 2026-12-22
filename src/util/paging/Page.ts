import type { Pageable } from "./Pageable";

/**
 * One page of results, plus the totals needed to show page numbers.
 *
 * @typeParam T type of the elements
 */
export interface Page<T> {
  content: T[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
}

/**
 * Builds a page from elements that were already selected, for example by a database query.
 *
 * @param content the elements on this page
 * @param pageable the page that was requested
 * @param totalElements number of elements across all pages
 * @returns the page, with the total number of pages computed
 */
export function createPage<T>(content: T[], pageable: Pageable, totalElements: number): Page<T> {
  return {
    content,
    page: pageable.page,
    size: pageable.size,
    totalElements,
    totalPages: Math.ceil(totalElements / pageable.size),
  };
}

/**
 * Cuts one page out of a full list.
 *
 * @param items all elements, already sorted
 * @param pageable the requested page
 * @returns the page; its content is empty when the page is past the end
 */
export function paginate<T>(items: T[], pageable: Pageable): Page<T> {
  const start = (pageable.page - 1) * pageable.size;
  return createPage(items.slice(start, start + pageable.size), pageable, items.length);
}
