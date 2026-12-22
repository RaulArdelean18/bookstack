import { AppError } from "./AppError";

/** Thrown when input breaks one or more validation rules (HTTP 400). */
export class ValidationError extends AppError {
  /** @param issues one message per broken rule */
  constructor(readonly issues: string[]) {
    super(issues.join("; "), 400);
  }
}
