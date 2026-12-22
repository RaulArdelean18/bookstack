# Bookstack

An online bookstore built with TypeScript, Next.js and Node.js. Work in progress.

## Running it

```bash
npm install
npm run dev
```

Then open http://localhost:3000/api/books. No database is needed: by default the app reads 120 books from `data/books-sample.json`.

| Variable | Default | Meaning |
|---|---|---|
| `REPO_TYPE` | `FILE` | `FILE` or `MEMORY` (starts empty) |
| `PAGE_SIZE` | `24` | Default page size, 1 to 100 |
| `BOOKS_FILE` | `data/books-sample.json` | JSON file used by `FILE` |

## API

- `GET /api/books`: `page`, `size`, `sort` (`title`, `price`, `year`), `direction`, `genre`, `author`, `yearFrom`, `yearTo`, `q`
- `GET /api/books/:id`

Prices are in cents.

## Structure

Each layer depends only on the ones before it: `domain`, `repository`, `service`, `ui`. Next.js routes in `app/` only forward requests to the controllers in `src/ui/api`. `RepositoryFactory` picks the storage from `REPO_TYPE`, and the same repository tests run against every implementation.

## Checks

```bash
npm test
npm run typecheck
npm run lint
```

## Data

Book metadata comes from [Open Library](https://openlibrary.org). Prices and stock are generated. Rebuild the sample with `node scripts/fetch-sample.ts`.

## Next

- Postgres repository and an import of 100k+ books
- Keyset pagination and GraphQL
- Storefront, cart and checkout
