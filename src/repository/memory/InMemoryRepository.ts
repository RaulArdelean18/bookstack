import type { Entity } from "../../domain/Entity";
import { type Page, paginate } from "../../util/paging/Page";
import type { Pageable } from "../../util/paging/Pageable";
import type { PagingRepository } from "../PagingRepository";

export class InMemoryRepository<E extends Entity<number>> implements PagingRepository<number, E> {
  protected readonly entities = new Map<number, E>();
  private lastId = 0;

  constructor(initial: E[] = []) {
    this.addAll(initial);
  }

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
