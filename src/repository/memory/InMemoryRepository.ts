import type { Entity } from "../../domain/Entity";
import { type Page, paginate } from "../../util/paging/Page";
import type { Pageable } from "../../util/paging/Pageable";
import type { PagingRepository } from "../PagingRepository";

/**
 * Repository that keeps its entities in a map. The data is lost when the process stops.
 *
 * @typeParam E type of the stored entity
 */
export class InMemoryRepository<E extends Entity<number>> implements PagingRepository<number, E> {
  protected readonly entities = new Map<number, E>();
  private lastId = 0;

  /** @param initial entities to start with */
  constructor(initial: E[] = []) {
    this.addAll(initial);
  }

  /**
   * Adds entities that already have ids, and continues numbering after the highest one.
   *
   * @param entities the entities to add
   */
  protected addAll(entities: E[]): void {
    for (const entity of entities) {
      this.entities.set(entity.id, entity);
      this.lastId = Math.max(this.lastId, entity.id);
    }
  }

  async findOne(id: number): Promise<E | null> {
    return this.entities.get(id) ?? null;
  }

  async findAll(): Promise<E[]> {
    return [...this.entities.values()];
  }

  async findAllPaged(pageable: Pageable): Promise<Page<E>> {
    return paginate(await this.findAll(), pageable);
  }

  async save(entity: Omit<E, "id">): Promise<E> {
    return this.insert(entity);
  }

  /** Stores one entity under the next free id. */
  protected insert(entity: Omit<E, "id">): E {
    const saved = { ...entity, id: ++this.lastId } as E;
    this.entities.set(saved.id, saved);
    return saved;
  }

  async update(entity: E): Promise<E | null> {
    if (!this.entities.has(entity.id)) return null;
    this.entities.set(entity.id, entity);
    return entity;
  }

  async delete(id: number): Promise<E | null> {
    const existing = this.entities.get(id) ?? null;
    this.entities.delete(id);
    return existing;
  }
}
