/** The GraphQL schema. The descriptions are shown to clients that explore the API. */
export const typeDefs = /* GraphQL */ `
  type Query {
    "Searches the catalog. A book must match every argument that is set."
    books(
      "Page size, 1 to 100. The server has a default."
      first: Int
      "The endCursor of the previous page. Works only with the same sort and direction."
      after: String
      genre: String
      "Exact name of the author."
      author: String
      yearFrom: Int
      yearTo: Int
      "Text to look for in the title and author."
      q: String
      sort: BookSortField = TITLE
      direction: SortDirection = ASC
    ): BookConnection!

    "One book, or null if it does not exist."
    book(id: ID!): Book

    "Every genre in the catalog, in alphabetical order."
    genres: [Genre!]!
  }

  type Book {
    id: ID!
    isbn: String
    title: String!
    author: String!
    publisher: String
    year: Int
    genre: String!
    description: String
    "Price in cents."
    priceCents: Int!
    stock: Int!
    "Average rating from 0 to 5."
    rating: Float
    coverUrl: String
    "Books to suggest next to this one. Meant for a single book, not for long lists."
    related(
      "The most books to return, 1 to 20."
      first: Int = 6
    ): RelatedBooks!
  }

  type RelatedBooks {
    "True if they have the same author, false if they only share the genre."
    sameAuthor: Boolean!
    books: [Book!]!
  }

  type BookConnection {
    edges: [BookEdge!]!
    pageInfo: PageInfo!
  }

  type BookEdge {
    cursor: String!
    node: Book!
  }

  type PageInfo {
    hasNextPage: Boolean!
    "Cursor of the last book on the page, or null if the page is empty."
    endCursor: String
  }

  type Genre {
    name: String!
    bookCount: Int!
  }

  enum BookSortField {
    TITLE
    PRICE
    YEAR
  }

  enum SortDirection {
    ASC
    DESC
  }
`;
