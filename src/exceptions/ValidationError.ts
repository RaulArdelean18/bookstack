import { AppError } from "./AppError";

export class ValidationError extends AppError {
  constructor(readonly issues: string[]) {
    super(issues.join("; "), 400);
  }
}
