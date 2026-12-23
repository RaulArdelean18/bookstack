import { InMemoryBookRepository } from "@/src/repository/memory/InMemoryBookRepository";
import { BookService } from "@/src/service/BookService";
import { BookController } from "@/src/ui/api/bookController";
import { BookValidator } from "@/src/validators/BookValidator";
import { newBook } from "../fixtures";

const repository = new InMemoryBookRepository(
  [1, 2, 3].map((id) => ({ ...newBook({ title: `Book ${id}`, priceCents: id * 100 }), id })),
);
const controller = new BookController(new BookService(repository, new BookValidator()), 2);
const list = (query: string) => controller.list(new Request(`http://localhost/api/books${query}`));

describe("GET /api/books", () => {
  it("uses the default page size", async () => {
    const response = await list("");
    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({ page: 1, size: 2, totalElements: 3, totalPages: 2 });
  });
  it("sorts", async () => {
    const body = await (await list("?sort=price&direction=desc&size=1")).json();
    expect(body.content[0].title).toBe("Book 3");
  });
  it("finds books by id", async () => {
    const { content } = await (await list("?ids=3,1,99")).json();
    expect(content.map((book: { id: number }) => book.id)).toEqual([1, 3]);
  });
  it("returns an empty page past the end", async () => {
    const response = await list("?page=9");
    expect(response.status).toBe(200);
    expect((await response.json()).content).toEqual([]);
  });
  it.each(["?page=0", "?page=abc", "?size=101", "?sort=isbn", "?yearFrom=x", "?yearTo=99999999999", "?q=%00a", "?ids=", "?ids=1,x"])("rejects %s", async (query) => {
    expect((await list(query)).status).toBe(400);
  });
});

describe("GET /api/books?cursor=", () => {
  it("follows nextCursor to the last page", async () => {
    const first = await (await list("?cursor=&sort=price&direction=desc")).json();
    expect(first.content.map((book: { id: number }) => book.id)).toEqual([3, 2]);
    const second = await (await list(`?cursor=${first.nextCursor}&sort=price&direction=desc`)).json();
    expect(second).toMatchObject({ content: [{ id: 1 }], size: 2, nextCursor: null });
  });
  it("rejects a cursor from another sort order", async () => {
    const { nextCursor } = await (await list("?cursor=&sort=price")).json();
    expect((await list(`?cursor=${nextCursor}&sort=title`)).status).toBe(400);
  });
  it("rejects a malformed cursor, or a cursor together with page", async () => {
    expect((await list("?cursor=abc")).status).toBe(400);
    expect((await list("?cursor=&page=2")).status).toBe(400);
  });
});

describe("GET /api/books/[id]", () => {
  it("returns the book", async () => {
    expect(await (await controller.get("2")).json()).toMatchObject({ id: 2, title: "Book 2" });
  });
  it("returns 404 for an unknown book", async () => {
    expect((await controller.get("99")).status).toBe(404);
  });
  it.each(["abc", "0", "1.5", "99999999999"])("returns 400 for the id %s", async (id) => {
    expect((await controller.get(id)).status).toBe(400);
  });
});
