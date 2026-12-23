import { InMemoryBookRepository } from "@/src/repository/memory/InMemoryBookRepository";
import { BookService } from "@/src/service/BookService";
import { createGraphQLHandler } from "@/src/ui/api/graphql/createGraphQLHandler";
import { BookValidator } from "@/src/validators/BookValidator";
import { newBook } from "../fixtures";

const repository = new InMemoryBookRepository(
  [1, 2, 3].map((id) => ({
    ...newBook({ title: `Book ${id}`, author: "Ana", priceCents: id * 100, genre: id === 3 ? "travel" : "art" }),
    id,
  })),
);
const handle = createGraphQLHandler(new BookService(repository, new BookValidator()), 2);

async function run(query: string, variables = {}) {
  const response = await handle(
    new Request("http://localhost/api/graphql", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ query, variables }),
    }),
  );
  return response.json();
}

afterEach(() => jest.restoreAllMocks());

describe("books", () => {
  const PAGE = `query ($after: String, $sort: BookSortField = PRICE) {
    books(after: $after, sort: $sort, direction: DESC) {
      edges { cursor node { id } }
      pageInfo { hasNextPage endCursor }
    }
  }`;

  it("follows endCursor to the last page", async () => {
    const first = (await run(PAGE)).data.books;
    expect(first.edges.map((edge: { node: { id: string } }) => edge.node.id)).toEqual(["3", "2"]);
    expect(first.pageInfo).toEqual({ hasNextPage: true, endCursor: first.edges[1].cursor });
    const second = (await run(PAGE, { after: first.pageInfo.endCursor })).data.books;
    expect(second.edges).toMatchObject([{ node: { id: "1" } }]);
    expect(second.pageInfo.hasNextPage).toBe(false);
  });
  it("can continue after any edge", async () => {
    const { edges } = (await run(PAGE)).data.books;
    expect((await run(PAGE, { after: edges[0].cursor })).data.books.edges[0].node.id).toBe("2");
  });
  it("filters, sorts by title by default and treats null as missing", async () => {
    const { data } = await run('{ books(genre: "art", q: "book", author: null, first: null) { edges { node { title } } } }');
    expect(data.books.edges).toEqual([{ node: { title: "Book 1" } }, { node: { title: "Book 2" } }]);
  });
  it("returns an empty page when nothing matches", async () => {
    const { data } = await run('{ books(q: "zzz") { edges { cursor } pageInfo { hasNextPage endCursor } } }');
    expect(data.books).toEqual({ edges: [], pageInfo: { hasNextPage: false, endCursor: null } });
  });
  it.each(["first: 0", "first: 101", 'after: "abc"', 'after: ""', "yearFrom: -1", 'q: " "'])("rejects %s", async (args) => {
    const { errors } = await run(`{ books(${args}) { edges { cursor } } }`);
    expect(errors[0].extensions.code).toBe("BAD_USER_INPUT");
  });
  it("rejects a cursor from another sort order", async () => {
    const { endCursor } = (await run(PAGE)).data.books.pageInfo;
    expect((await run(PAGE, { after: endCursor, sort: "TITLE" })).errors[0].message).toContain("cursor");
  });
});

describe("book", () => {
  it("returns a book with its related books", async () => {
    const { data } = await run("{ book(id: 1) { title related(first: 1) { sameAuthor books { id } } } }");
    expect(data.book).toMatchObject({ title: "Book 1", related: { sameAuthor: true, books: [{}] } });
  });
  it("returns null for an unknown book", async () => {
    expect(await run("{ book(id: 99) { title } }")).toEqual({ data: { book: null } });
  });
  it("rejects a malformed id", async () => {
    expect((await run('{ book(id: "x") { title } }')).errors[0].extensions.code).toBe("BAD_USER_INPUT");
  });
});

it("lists the genres", async () => {
  expect((await run("{ genres { name bookCount } }")).data.genres).toEqual([
    { name: "art", bookCount: 2 },
    { name: "travel", bookCount: 1 },
  ]);
});

it("explains mistakes in the query", async () => {
  expect((await run("{ books { nope } }")).errors[0].message).toContain("nope");
  expect((await run("{")).errors[0].message).toContain("Syntax Error");
});

it("stops requests that load books too many times", async () => {
  const search = jest.spyOn(repository, "findOne");
  const fields = Array.from({ length: 50 }, (_, i) => `b${i}: book(id: 1) { id }`).join(" ");
  expect((await run(`{ ${fields} }`)).errors[0].message).toContain("more than 20 times");
  expect(search).toHaveBeenCalledTimes(20);
});

it("hides the details of unexpected errors", async () => {
  const log = jest.spyOn(console, "error").mockImplementation(() => {});
  jest.spyOn(repository, "countByGenre").mockRejectedValue(new Error("secret"));
  const result = await run("{ genres { name } }");
  expect(result.errors[0]).toMatchObject({ message: "Internal server error" });
  expect(JSON.stringify(result)).not.toContain("secret");
  expect(log).toHaveBeenCalled();
});
