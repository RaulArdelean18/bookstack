import { AppError } from "./AppError";

export class NotFoundError extends AppError {
  constructor(entity: string, id: string | number) {
    super(`${entity} with id ${id} was not found`, 404);
  }
}
