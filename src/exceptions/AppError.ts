/**
 * Base class for all application errors. Carries the HTTP status the API should answer with.
 */
export class AppError extends Error {
  /**
   * @param message description of the error
   * @param status HTTP status code, 500 by default
   * @param options standard error options, such as the original cause
   */
  constructor(
    message: string,
    readonly status: number = 500,
    options?: ErrorOptions,
  ) {
    super(message, options);
    this.name = new.target.name;
  }
}
