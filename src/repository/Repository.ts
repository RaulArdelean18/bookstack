import type { Entity } from "../domain/Entity";

/**
 * Basic storage operations, independent of where the data is kept.
 *
 * @typeParam ID type of the entity id
 * @typeParam E type of the stored entity
 */
export interface Repository<ID, E extends Entity<ID>> {
  /**
   * Finds an entity by id.
   *
   * @param id the id to look up
   * @returns the entity, or null if it does not exist
   */
  findOne(id: ID): Promise<E | null>;
  /** @returns every stored entity */
  findAll(): Promise<E[]>;
  /**
   * Stores a new entity and assigns its id.
   *
   * @param entity the entity, without an id
   * @returns the saved entity, including its new id
   */
  save(entity: Omit<E, "id">): Promise<E>;
  /**
   * Replaces the entity that has the same id.
   *
   * @param entity the new version of the entity
   * @returns the updated entity, or null if the id does not exist
   */
  update(entity: E): Promise<E | null>;
  /**
   * Removes an entity.
   *
   * @param id id of the entity to remove
   * @returns the removed entity, or null if the id does not exist
   */
  delete(id: ID): Promise<E | null>;
}
