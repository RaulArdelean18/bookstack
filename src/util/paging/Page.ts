import type { Pageable } from "./Pageable";

export interface Page<T> {
  content: T[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
}

export function createPage<T>(content: T[], pageable: Pageable, totalElements: number): Page<T> {
  return {
    content,
    page: pageable.page,
    size: pageable.size,
    totalElements,
    totalPages: Math.ceil(totalElements / pageable.size),
  };
}

export function paginate<T>(items: T[], pageable: Pageable): Page<T> {
  const start = (pageable.page - 1) * pageable.size;
  return createPage(items.slice(start, start + pageable.size), pageable, items.length);
}
