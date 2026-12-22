import { AppError } from "./AppError";

/** Thrown when an entity does not exist (HTTP 404). */
export class NotFoundError extends AppError {
  /**
   * @param entity name of the entity type, for example "Book"
   * @param id the id that was looked up
   */
  constructor(entity: string, id: string | number) {
    super(`${entity} with id ${id} was not found`, 404);
  }
}
