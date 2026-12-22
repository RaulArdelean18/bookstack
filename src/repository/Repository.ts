import type { Entity } from "../domain/Entity";

export interface Repository<ID, E extends Entity<ID>> {
  findOne(id: ID): Promise<E | null>;
  findAll(): Promise<E[]>;
  save(entity: Omit<E, "id">): Promise<E>;
  /** Returns null when no entity has this id. */
  update(entity: E): Promise<E | null>;
  /** Returns the removed entity, or null when no entity has this id. */
  delete(id: ID): Promise<E | null>;
}
