export interface Validator<T> {
  /** Throws a ValidationError when the entity is invalid. */
  validate(entity: T): void;
}
