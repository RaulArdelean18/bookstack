# Bookstack

An online bookstore built with TypeScript, Next.js and Node.js. Work in progress.

## Running it

```bash
npm install
npm run dev
```

Then open http://localhost:3000. No database is needed: by default the app reads 120 books from `data/books-sample.json`.

| Variable | Default | Meaning |
|---|---|---|
| `REPO_TYPE` | `FILE` | `DATABASE`, `FILE` or `MEMORY` (starts empty) |
| `PAGE_SIZE` | `24` | Default page size, 1 to 100 |
| `BOOKS_FILE` | `data/books-sample.json` | JSON file used by `FILE` |
| `DATABASE_URL` | none | Postgres connection string, needed by `DATABASE` |

### With Postgres

Create an empty database named `bookstack`. Copy `.env.example` to `.env.local`, then set `REPO_TYPE=DATABASE` and your own `DATABASE_URL`. Then:

```bash
npm run data:prepare   # builds data/books.csv, about 150,000 books
npm run db:migrate     # creates the tables
npm run db:seed        # imports the CSV
npm run dev
```

`data:prepare` streams the Open Library dumps, so it needs a good connection and several minutes, but little disk space.

## API

- `GET /api/books`: `page`, `size`, `sort` (`title`, `price`, `year`), `direction`, `genre`, `author`, `yearFrom`, `yearTo`, `q`, `ids` (comma separated)
- `GET /api/books?cursor=`: the same list with keyset pagination, which stays fast on deep pages. Start with an empty `cursor`, then send the `nextCursor` from each response. It is `null` on the last page. Takes the same parameters, except `page`.
- `GET /api/books/:id`

Prices are in cents.

## Structure

Each layer depends only on the ones before it: `domain`, `repository`, `service`, `ui`. Next.js routes in `app/` only forward requests to the controllers in `src/ui/api`. `RepositoryFactory` picks the storage from `REPO_TYPE`, and the same repository tests run against every implementation. For Postgres they use an embedded database (PGlite), so no server is needed.

## Checks

```bash
npm test
npm run typecheck
npm run lint
```

## Data

Book metadata comes from [Open Library](https://openlibrary.org). Prices and stock are generated. Rebuild the sample with `npm run data:sample`.
