import type { Entity } from "../domain/Entity";
import type { Page } from "../util/paging/Page";
import type { Pageable } from "../util/paging/Pageable";
import type { Repository } from "./Repository";

/**
 * Repository that can also return its entities one page at a time.
 *
 * @typeParam ID type of the entity id
 * @typeParam E type of the stored entity
 */
export interface PagingRepository<ID, E extends Entity<ID>> extends Repository<ID, E> {
  /**
   * @param pageable the requested page
   * @returns one page of entities
   */
  findAllPaged(pageable: Pageable): Promise<Page<E>>;
}
