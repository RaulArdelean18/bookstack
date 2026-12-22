/**
 * Chooses which page numbers to show: the first, the last and those around the current one.
 *
 * @param current the current page
 * @param total number of pages
 * @returns the page numbers, with null where pages were left out
 */
export function pageNumbers(current: number, total: number): (number | null)[] {
  const pages = [1, current - 1, current, current + 1, total].filter(
    (page, i, all) => page >= 1 && page <= total && all.indexOf(page) === i,
  );
  pages.sort((a, b) => a - b);

  const result: (number | null)[] = [];
  for (const page of pages) {
    const previous = result.at(-1);
    if (previous && page - previous === 2) result.push(page - 1);
    else if (previous && page - previous > 2) result.push(null);
    result.push(page);
  }
  return result;
}
