# Bookstack

[![CI](https://github.com/RaulArdelean18/bookstack/actions/workflows/ci.yml/badge.svg)](https://github.com/RaulArdelean18/bookstack/actions/workflows/ci.yml)

An online bookstore built with TypeScript, Next.js and Node.js.

**Live demo: https://bookstack.raulardelean.com**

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
| `ORDERS_FILE` | `data/orders.json` | Where `FILE` saves the orders |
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
- `POST /api/orders`: places an order. The body has a `code` (32 random hexadecimal digits), `customer`, `payment` (`delivery` or `test-card`) and `lines` (`bookId`, `quantity`). Answers 409 with the copies that are left if there are not enough. Sending the same `code` again returns the first order.
- `GET /api/orders/:code`

Prices are in cents.

### GraphQL

`/api/graphql` answers queries for `books` (Relay-style pages), `book(id)` and `genres`. Open it in a browser to try queries in GraphiQL. For example, a book page in one request:

```graphql
{
  book(id: 1) {
    title
    author
    priceCents
    related(first: 3) {
      sameAuthor
      books { id title }
    }
  }
}
```

To get the next page of `books`, send `pageInfo.endCursor` as `after`. One request can load books at most 20 times, so a nested query cannot overload the database.

## Orders

Placing an order checks the stock, lowers it and saves the order in one database transaction. The ordered books are locked with `SELECT ... FOR UPDATE`, so when two customers want the last copy, only one gets it. Payments are simulated. With `FILE`, orders also lower the stock in `BOOKS_FILE`.

## Performance

Measured with `npm run bench` on 149,972 books, in Postgres 18 on the same computer. Times are the median of 30 runs with the data already in memory.

Loading a page of 24 books sorted by price. With an offset, Postgres reads and throws away every book before the page. Keyset pagination jumps to the right place in the `(price_cents, id)` index:

| Page | Offset | Keyset | Ratio |
|---|---|---|---|
| 1 | 0.7 ms | 0.7 ms | 1.0x |
| 100 | 2.0 ms | 0.9 ms | 2.3x |
| 1,000 | 17.7 ms | 1.1 ms | 15.4x |
| 5,000 | 81.5 ms | 1.5 ms | 56.1x |

Finding every book with a text in its title or author, with and without the trigram index:

| Search | Matches | Without index | With index | Ratio |
|---|---|---|---|---|
| tolkien | 22 | 120.6 ms | 1.4 ms | 85.8x |
| roman empire | 27 | 122.4 ms | 2.6 ms | 46.4x |
| history | 2,161 | 124.0 ms | 15.1 ms | 8.2x |

The catalog uses offsets, because its page numbers let people jump to any page. The REST and GraphQL APIs also offer keyset pagination.

## Structure

Each layer depends only on the ones before it: `domain`, `repository`, `service`, `ui`. Next.js routes in `app/` only forward requests to the controllers in `src/ui/api`. `RepositoryFactory` picks the storage from `REPO_TYPE`, and the same repository tests run against every implementation. For Postgres they use an embedded database (PGlite), so no server is needed.

## Deployment

The demo runs on Vercel, with the database on Neon. Both are in Frankfurt. Every merge to `main` is published automatically.

## Checks

```bash
npm test
npm run typecheck
npm run lint
npm run test:e2e   # builds the app and buys books in Chrome
```

The browser tests need Google Chrome and use a copy of the sample books, so no database is needed. GitHub Actions runs all the checks on every pull request.

## Data

Book metadata comes from [Open Library](https://openlibrary.org). Prices and stock are generated. Rebuild the sample with `npm run data:sample`.
