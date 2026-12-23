// Measures how fast Postgres finds pages and search results. It only reads.
// Run with: npm run bench
import { Client } from "pg";

const PAGE_SIZE = 24;
const PAGES = [1, 100, 1000, 5000];
const SEARCHES = ["tolkien", "roman empire", "history"];
const ROUNDS = 30;

interface Query {
  text: string;
  values: unknown[];
}

/** One way to get a result, with the times it took in milliseconds. */
interface Variant extends Query {
  /** Runs before the query and is not measured. */
  setup: string;
  times: number[];
}

const variant = (query: Query, setup = "reset enable_bitmapscan"): Variant => ({
  ...query,
  setup,
  times: [],
});

/**
 * Runs the variants in turns, so anything that slows the computer down affects all of them.
 *
 * @param client an open connection
 * @param variants queries that must return the same rows
 */
async function measure(client: Client, variants: Variant[]): Promise<void> {
  for (let round = -2; round < ROUNDS; round++) {
    const results: string[] = [];
    for (const { setup, text, values, times } of variants) {
      await client.query(setup);
      const start = performance.now();
      const { rows } = await client.query(text, values);
      const time = performance.now() - start;
      // The first rounds only bring the data into memory.
      if (round >= 0) times.push(time);
      results.push(JSON.stringify(rows));
    }
    if (new Set(results).size > 1) throw new Error("The variants returned different rows");
  }
}

function median(times: number[]): number {
  const sorted = times.toSorted((a, b) => a - b);
  const middle = sorted.length / 2;
  return (sorted[Math.floor(middle)] + sorted[Math.ceil(middle) - 1]) / 2;
}

function printRow(name: string, [slow, fast]: Variant[]): void {
  const [a, b] = [median(slow.times), median(fast.times)];
  console.log(`| ${name} | ${a.toFixed(1)} ms | ${b.toFixed(1)} ms | ${(a / b).toFixed(1)}x |`);
}

/** Compares OFFSET with continuing after the last book of the previous page. */
async function comparePaging(client: Client): Promise<void> {
  console.log("\n| Page | Offset | Keyset | Ratio |\n|---|---|---|---|");
  for (const page of PAGES) {
    const skipped = (page - 1) * PAGE_SIZE;
    const offset = {
      text: "select * from books order by price_cents, id limit $1 offset $2",
      values: [PAGE_SIZE, skipped],
    };
    let keyset = {
      text: "select * from books order by price_cents, id limit $1",
      values: [PAGE_SIZE],
    };
    if (page > 1) {
      const { rows } = await client.query(
        "select price_cents, id from books order by price_cents, id limit 1 offset $1",
        [skipped - 1],
      );
      if (rows.length === 0) throw new Error(`There is no page ${page}. Import more books first.`);
      keyset = {
        text: "select * from books where (price_cents, id) > ($2, $3) order by price_cents, id limit $1",
        values: [PAGE_SIZE, rows[0].price_cents, rows[0].id],
      };
    }
    const variants = [variant(offset), variant(keyset)];
    await measure(client, variants);
    printRow(page.toLocaleString("en"), variants);
  }
}

/** Compares searching with and without the trigram index. */
async function compareSearch(client: Client): Promise<void> {
  console.log("\n| Search | Matches | Without index | With index | Ratio |\n|---|---|---|---|---|");
  for (const search of SEARCHES) {
    const query = {
      text: "select count(*)::int as matches from books where (title || ' ' || author) ilike $1",
      values: [`%${search}%`],
    };
    // Postgres can read this kind of index only with a bitmap scan.
    const variants = [variant(query, "set enable_bitmapscan = off"), variant(query)];
    await measure(client, variants);
    const { rows } = await client.query(query.text, query.values);
    printRow(`${search} | ${rows[0].matches.toLocaleString("en")}`, variants);
  }
}

async function main(): Promise<void> {
  if (!process.env.DATABASE_URL) throw new Error("Set DATABASE_URL in .env.local first");
  const client = new Client({ connectionString: process.env.DATABASE_URL });
  await client.connect();
  try {
    const { rows } = await client.query("select count(*)::int as total from books");
    console.log(`${rows[0].total.toLocaleString("en")} books, median of ${ROUNDS} runs`);
    await comparePaging(client);
    await compareSearch(client);
  } finally {
    await client.end();
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
