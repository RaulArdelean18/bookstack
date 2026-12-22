// Builds data/books.csv from the Open Library dumps.
// The dumps are read as a stream and never saved to disk: the editions dump is
// 12 GB, but reading stops as soon as enough books were found.
// Run with: npm run data:prepare -- 150000
import { createWriteStream } from "node:fs";
import { rename } from "node:fs/promises";
import { createInterface } from "node:readline";
import { Readable } from "node:stream";
import { pipeline } from "node:stream/promises";
import type { ReadableStream } from "node:stream/web";
import { createGunzip } from "node:zlib";
import { isValidIsbn } from "../src/validators/isbn";
import { generatedFields } from "./generatedFields";

const EDITIONS_URL = "https://openlibrary.org/data/ol_dump_editions_latest.txt.gz";
const AUTHORS_URL = "https://openlibrary.org/data/ol_dump_authors_latest.txt.gz";
const OUTPUT = "data/books.csv";
const MAX_ATTEMPTS = 5;

const COLUMNS = [
  "isbn", "title", "author", "publisher", "year", "genre",
  "description", "priceCents", "stock", "rating", "coverUrl",
] as const;

// The first genre that matches one of the subjects wins, so specific ones come first.
const GENRES: [string, RegExp][] = [
  ["science fiction", /science fiction/i],
  ["fantasy", /fantasy/i],
  ["mystery", /mystery|detective|thriller|crime fiction/i],
  ["romance", /romance|love stories/i],
  ["children", /juvenile|children/i],
  ["poetry", /poetry|poems/i],
  ["biography", /biograph/i],
  ["business", /business|economics|management|finance/i],
  ["philosophy", /philosophy/i],
  ["religion", /religio|bible|christian|theology/i],
  ["art", /\bart\b|painting|photography|architecture/i],
  ["travel", /travel|guidebooks/i],
  ["science", /science|mathematics|physics|biology|medical|psychology/i],
  ["history", /history/i],
  ["fiction", /fiction/i],
];

interface Edition {
  title?: string;
  authors?: { key: string }[];
  isbn_13?: string[];
  isbn_10?: string[];
  publishers?: string[];
  publish_date?: string;
  subjects?: string[];
  languages?: { key: string }[];
  covers?: number[];
  description?: string | { value: string };
  works?: { key: string }[];
}

interface Candidate {
  key: string;
  authorKey: string;
  isbn: string;
  title: string;
  publisher: string | null;
  year: number;
  genre: string;
  description: string | null;
  coverUrl: string | null;
}

/** Downloads a file in chunks. If the connection drops, continues from the same byte. */
async function* download(url: string, signal: AbortSignal): AsyncGenerator<Uint8Array> {
  let offset = 0;
  for (let attempt = 1; ; attempt++) {
    try {
      const response = await fetch(url, { headers: { Range: `bytes=${offset}-` }, signal });
      if (response.status !== 206 || !response.body) {
        throw new Error(`${url} returned ${response.status}`);
      }
      url = response.url;
      for await (const chunk of Readable.fromWeb(response.body as ReadableStream<Uint8Array>)) {
        offset += chunk.length;
        attempt = 1;
        yield chunk;
      }
      return;
    } catch (error) {
      if (signal.aborted || attempt >= MAX_ATTEMPTS) throw error;
      console.warn(`Connection lost at byte ${offset}, trying again`);
      await new Promise((resolve) => setTimeout(resolve, attempt * 2000));
    }
  }
}

/** Calls onRecord for every record in a dump, until it returns true. */
async function readDump(
  url: string,
  onRecord: (key: string, json: string) => boolean,
): Promise<void> {
  const stop = new AbortController();
  const gunzip = createGunzip();
  const finished = pipeline(Readable.from(download(url, stop.signal)), gunzip, { signal: stop.signal });
  finished.catch(() => undefined); // awaited below
  const lines = createInterface({ input: gunzip, crlfDelay: Infinity });
  // Stopping early makes readline emit an error too. Real failures reach `finished`.
  lines.on("error", () => undefined);
  let stopped = false;
  try {
    for await (const line of lines) {
      // Columns: type, key, revision, last modified, JSON
      const columns = line.split("\t");
      if (columns.length >= 5 && onRecord(columns[1], columns.slice(4).join("\t"))) {
        stopped = true;
        break;
      }
    }
  } finally {
    if (stopped) stop.abort();
  }
  if (!stopped) await finished;
}

/** Returns null when the edition lacks something the shop needs. */
function toCandidate(key: string, edition: Edition): Candidate | null {
  const isbn = [...(edition.isbn_13 ?? []), ...(edition.isbn_10 ?? [])].find(isValidIsbn);
  const authorKey = edition.authors?.[0]?.key;
  const title = edition.title?.trim();
  const year = Number(edition.publish_date?.match(/\b(1[5-9]\d\d|20\d\d)\b/)?.[0]);
  const subjects = edition.subjects?.join(" | ") ?? "";
  const genre = GENRES.find(([, pattern]) => pattern.test(subjects))?.[0];
  const isEnglish = edition.languages?.[0]?.key === "/languages/eng";

  if (!isbn || !authorKey || !title || title.length > 500 || !genre || !isEnglish) return null;
  if (!year || year > new Date().getFullYear() || /erotic/i.test(subjects)) return null;

  const description =
    typeof edition.description === "string" ? edition.description : edition.description?.value;
  const cover = edition.covers?.find((id) => id > 0);
  return {
    key, authorKey, isbn, title, year, genre,
    publisher: edition.publishers?.[0] ?? null,
    description: description?.trim() || null,
    coverUrl: cover ? `https://covers.openlibrary.org/b/id/${cover}-M.jpg` : null,
  };
}

/** Collects books, keeping one edition per work and one book per ISBN. */
async function findBooks(target: number): Promise<Candidate[]> {
  const books: Candidate[] = [];
  const seen = new Set<string>();
  let read = 0;
  await readDump(EDITIONS_URL, (key, json) => {
    if (++read % 250_000 === 0) console.log(`Editions read: ${read}, books found: ${books.length}`);
    const edition = JSON.parse(json) as Edition;
    const book = toCandidate(key, edition);
    const work = edition.works?.[0]?.key ?? key;
    if (book && !seen.has(work) && !seen.has(book.isbn)) {
      seen.add(work).add(book.isbn);
      books.push(book);
    }
    return books.length >= target;
  });
  return books;
}

/** Looks up the names for a set of author keys. */
async function findAuthorNames(keys: Set<string>): Promise<Map<string, string>> {
  const names = new Map<string, string>();
  let read = 0;
  await readDump(AUTHORS_URL, (key, json) => {
    if (++read % 2_000_000 === 0) console.log(`Authors read: ${read}, names found: ${names.size}`);
    if (keys.has(key)) {
      const name = (JSON.parse(json) as { name?: string }).name?.trim();
      if (name && name.length <= 300) names.set(key, name);
    }
    return names.size === keys.size;
  });
  return names;
}

function* toCsv(books: Candidate[], names: Map<string, string>): Generator<string> {
  yield COLUMNS.join(",") + "\n";
  for (const book of books) {
    const author = names.get(book.authorKey);
    if (!author) continue;
    const row = { ...book, ...generatedFields(book.key), author, rating: null };
    yield COLUMNS.map((column) => escapeCsv(row[column])).join(",") + "\n";
  }
}

function escapeCsv(value: string | number | null): string {
  if (value === null) return "";
  const text = String(value).replaceAll("\0", "");
  return /[",\r\n]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
}

async function main(): Promise<void> {
  const target = Number(process.argv[2] ?? 150_000);
  if (!Number.isInteger(target) || target < 1) throw new Error("The number of books must be a positive integer");

  const books = await findBooks(target);
  console.log(`Found ${books.length} books, looking up their authors`);
  const names = await findAuthorNames(new Set(books.map((book) => book.authorKey)));

  await pipeline(Readable.from(toCsv(books, names)), createWriteStream(`${OUTPUT}.tmp`));
  await rename(`${OUTPUT}.tmp`, OUTPUT);
  console.log(`Wrote ${books.filter((book) => names.has(book.authorKey)).length} books to ${OUTPUT}`);
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
