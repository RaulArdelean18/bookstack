/** A request for one page of results. */
export interface Pageable {
  /** 1-based page number. */
  page: number;
  /** Maximum number of elements on the page. */
  size: number;
}
