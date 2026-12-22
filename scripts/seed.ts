// Loads data/books.csv into Postgres. Safe to run again: known ISBNs are skipped.
// Run with: npm run db:seed
import { createReadStream } from "node:fs";
import { connect } from "../src/repository/db/connection";
import { DbBookRepository } from "../src/repository/db/DbBookRepository";
import { ImportService } from "../src/service/ImportService";
import { BookValidator } from "../src/validators/BookValidator";

async function main(): Promise<void> {
  const file = process.argv[2] ?? "data/books.csv";
  if (!process.env.DATABASE_URL) throw new Error("Set DATABASE_URL in .env.local first");

  const { db, close } = connect(process.env.DATABASE_URL);
  const importer = new ImportService(new DbBookRepository(db), new BookValidator());
  const start = performance.now();
  try {
    const report = await importer.importBooks(createReadStream(file), ({ read, saved }) => {
      if (read % 10_000 === 0) console.log(`Read ${read}, saved ${saved}`);
    });
    console.log(report);
    console.log(`Finished in ${((performance.now() - start) / 1000).toFixed(1)} s`);
  } finally {
    await close();
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
