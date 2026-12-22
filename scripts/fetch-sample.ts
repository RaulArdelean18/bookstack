// Builds data/books-sample.json (used when REPO_TYPE=FILE) from the Open Library search API.
// Title, author, year, publisher, rating and cover are real. Price and stock are generated.
// Run with: npm run data:sample
import { writeFile } from "node:fs/promises";
import { generatedFields } from "./generatedFields";

const GENRES = ["fantasy", "science fiction", "mystery", "romance", "history", "biography"];
const BOOKS_PER_GENRE = 20;
const FIELDS = "key,title,author_name,first_publish_year,isbn,publisher,cover_i,ratings_average";

interface SearchDoc {
  key: string;
  title: string;
  author_name?: string[];
  first_publish_year?: number;
  isbn?: string[];
  publisher?: string[];
  cover_i?: number;
  ratings_average?: number;
}

function isIsbn13(isbn: string): boolean {
  if (!/^97[89]\d{10}$/.test(isbn)) return false;
  return [...isbn].reduce((sum, d, i) => sum + Number(d) * (i % 2 === 0 ? 1 : 3), 0) % 10 === 0;
}

async function fetchGenre(genre: string) {
  const params = new URLSearchParams({
    q: `subject:"${genre}" language:eng`,
    fields: FIELDS,
    limit: "60",
  });
  const response = await fetch(`https://openlibrary.org/search.json?${params}`, {
    signal: AbortSignal.timeout(40_000),
  });
  if (!response.ok) throw new Error(`Open Library returned ${response.status} for ${genre}`);
  const { docs } = (await response.json()) as { docs: SearchDoc[] };
  return docs.map((doc) => ({ doc, genre }));
}

async function main(): Promise<void> {
  const seen = new Set<string>();
  const books: object[] = [];

  for (const group of await Promise.all(GENRES.map(fetchGenre))) {
    let count = 0;
    for (const { doc, genre } of group) {
      const isbn = doc.isbn?.find(isIsbn13);
      const author = doc.author_name?.[0];
      if (count === BOOKS_PER_GENRE || !isbn || !author || !doc.cover_i || seen.has(doc.key)) continue;
      seen.add(doc.key);
      count++;
      books.push({
        id: books.length + 1,
        isbn,
        title: doc.title,
        author,
        publisher: doc.publisher?.[0] ?? null,
        year: doc.first_publish_year ?? null,
        genre,
        description: null,
        ...generatedFields(doc.key),
        rating: doc.ratings_average ? Math.round(doc.ratings_average * 10) / 10 : null,
        coverUrl: `https://covers.openlibrary.org/b/id/${doc.cover_i}-M.jpg`,
      });
    }
  }

  await writeFile("data/books-sample.json", JSON.stringify(books, null, 2) + "\n");
  console.log(`Wrote ${books.length} books`);
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
