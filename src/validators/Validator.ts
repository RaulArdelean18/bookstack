/**
 * Checks that an entity respects the business rules.
 *
 * @typeParam T type of the validated entity
 */
export interface Validator<T> {
  /**
   * Validates an entity.
   *
   * @param entity the entity to check
   * @throws ValidationError if the entity is invalid
   */
  validate(entity: T): void;
}
