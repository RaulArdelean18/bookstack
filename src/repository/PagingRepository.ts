import type { Entity } from "../domain/Entity";
import type { Page } from "../util/paging/Page";
import type { Pageable } from "../util/paging/Pageable";
import type { Repository } from "./Repository";

export interface PagingRepository<ID, E extends Entity<ID>> extends Repository<ID, E> {
  findAllPaged(pageable: Pageable): Promise<Page<E>>;
}
