import type { Readable } from "node:stream";
import { parse } from "csv-parse";
import type { NewBook } from "../domain/Book";
import { ValidationError } from "../exceptions/ValidationError";
import type { BookRepository } from "../repository/BookRepository";
import type { Validator } from "../validators/Validator";

const BATCH_SIZE = 1000;
const MAX_REPORTED_ERRORS = 20;

/** The outcome of an import. */
export interface ImportReport {
  read: number;
  saved: number;
  /** Rows skipped because their ISBN was already stored. */
  duplicates: number;
  invalid: number;
  /** The first invalid rows. The row number counts data rows, starting at 1. */
  errors: { row: number; issues: string[] }[];
}

/** Imports books from CSV files of any size. */
export class ImportService {
  /**
   * @param books where the books are saved
   * @param validator rules every row must respect
   */
  constructor(
    private readonly books: BookRepository,
    private readonly validator: Validator<NewBook>,
  ) {}

  /**
   * Reads a CSV file row by row and saves the valid books in batches, so the
   * whole file is never in memory. Invalid rows and duplicates are skipped.
   *
   * @param csv the file, with a header row naming the book fields
   * @param onProgress called with the current report after every batch
   * @returns what was saved and what was skipped
   * @throws CsvError if the file is not valid CSV; batches saved before that are kept
   */
  async importBooks(csv: Readable, onProgress?: (report: ImportReport) => void): Promise<ImportReport> {
    const report: ImportReport = { read: 0, saved: 0, duplicates: 0, invalid: 0, errors: [] };
    let batch: NewBook[] = [];

    const saveBatch = async () => {
      const saved = await this.books.saveAll(batch);
      report.saved += saved;
      report.duplicates += batch.length - saved;
      batch = [];
      onProgress?.(report);
    };

    const parser = parse({ columns: true, bom: true, skip_empty_lines: true });
    csv.on("error", (error) => parser.destroy(error));
    for await (const row of csv.pipe(parser)) {
      report.read++;
      const book = toBook(row as Record<string, string | undefined>);
      try {
        this.validator.validate(book);
      } catch (error) {
        if (!(error instanceof ValidationError)) throw error;
        report.invalid++;
        if (report.errors.length < MAX_REPORTED_ERRORS) {
          report.errors.push({ row: report.read, issues: error.issues });
        }
        continue;
      }
      batch.push(book);
      if (batch.length === BATCH_SIZE) await saveBatch();
    }
    if (batch.length > 0) await saveBatch();
    return report;
  }
}

/** Converts a CSV row to a book. Bad numbers become NaN, which the validator rejects. */
function toBook(row: Record<string, string | undefined>): NewBook {
  const optional = (value: string | undefined) => value?.trim() || null;
  const optionalNumber = (value: string | undefined) => (value?.trim() ? Number(value) : null);
  const requiredNumber = (value: string | undefined) => optionalNumber(value) ?? NaN;
  return {
    isbn: optional(row.isbn),
    title: row.title?.trim() ?? "",
    author: row.author?.trim() ?? "",
    publisher: optional(row.publisher),
    year: optionalNumber(row.year),
    genre: row.genre?.trim() ?? "",
    description: optional(row.description),
    priceCents: requiredNumber(row.priceCents),
    stock: requiredNumber(row.stock),
    rating: optionalNumber(row.rating),
    coverUrl: optional(row.coverUrl),
  };
}
