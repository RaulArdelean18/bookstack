import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { OutOfStockError } from "@/src/exceptions/OutOfStockError";
import type { BookRepository } from "@/src/repository/BookRepository";
import { DbBookRepository } from "@/src/repository/db/DbBookRepository";
import { DbOrderRepository } from "@/src/repository/db/DbOrderRepository";
import { FileBookRepository } from "@/src/repository/file/FileBookRepository";
import { FileOrderRepository } from "@/src/repository/file/FileOrderRepository";
import { InMemoryBookRepository } from "@/src/repository/memory/InMemoryBookRepository";
import { InMemoryOrderRepository } from "@/src/repository/memory/InMemoryOrderRepository";
import type { OrderRepository } from "@/src/repository/OrderRepository";
import { newBook, newOrder } from "../fixtures";
import { createTestDatabase, type TestDatabase } from "../testDatabase";

let dir: string;
let database: TestDatabase;
beforeAll(async () => { database = await createTestDatabase(); }, 60_000);
afterAll(() => database.close());
beforeEach(async () => {
  dir = await mkdtemp(join(tmpdir(), "bookstack-"));
  await database.clear();
});
afterEach(() => rm(dir, { recursive: true }));

const file = (name: string) => join(dir, name);
const implementations: [string, () => BookRepository, (books: BookRepository) => OrderRepository][] = [
  ["MEMORY", () => new InMemoryBookRepository(), (books) => new InMemoryOrderRepository(books)],
  ["FILE", () => new FileBookRepository(file("books.json")), (books) => new FileOrderRepository(file("orders.json"), books)],
  ["DATABASE", () => new DbBookRepository(database.db), () => new DbOrderRepository(database.db)],
];

// Every implementation has to pass the same tests.
describe.each(implementations)("OrderRepository (%s)", (_name, createBooks, createOrders) => {
  let books: BookRepository;
  let orders: OrderRepository;
  const code = (n: number) => String(n).padStart(32, "0");
  const stockOf = async (id: number) => (await books.findOne(id))?.stock;

  beforeEach(async () => {
    books = createBooks();
    orders = createOrders(books);
    await books.save(newBook({ title: "Dune", priceCents: 1500, stock: 5 }));
    await books.save(newBook({ title: "Emma", priceCents: 999, stock: 2 }));
  });

  it("saves the order with catalog prices and lowers the stock", async () => {
    const lines = [{ bookId: 2, quantity: 2 }, { bookId: 1, quantity: 1 }];
    const order = await orders.place(newOrder({ lines }));
    expect(order).toMatchObject({
      id: 1,
      status: "confirmed",
      totalCents: 3498,
      items: [
        { bookId: 1, title: "Dune", quantity: 1, unitPriceCents: 1500 },
        { bookId: 2, title: "Emma", quantity: 2, unitPriceCents: 999 },
      ],
    });
    expect([await stockOf(1), await stockOf(2)]).toEqual([4, 0]);
    expect(await orders.findByCode(order.code)).toEqual(order);
  });

  it("marks orders paid by card as paid", async () => {
    expect((await orders.place(newOrder({ payment: "test-card" }))).status).toBe("paid");
  });

  it("changes nothing when one of the books has too few copies", async () => {
    const lines = [{ bookId: 1, quantity: 1 }, { bookId: 2, quantity: 3 }, { bookId: 9, quantity: 1 }];
    const error = await orders.place(newOrder({ lines })).catch((e) => e);
    expect(error).toBeInstanceOf(OutOfStockError);
    expect(error.books).toEqual([{ bookId: 2, available: 2 }, { bookId: 9, available: 0 }]);
    expect([await stockOf(1), await stockOf(2)]).toEqual([5, 2]);
    expect(await orders.findByCode(newOrder().code)).toBeNull();
  });

  it("creates one order when the same one is sent twice", async () => {
    const [first, second] = await Promise.all([orders.place(newOrder()), orders.place(newOrder())]);
    expect(second).toEqual(first);
    expect(await stockOf(1)).toBe(4);
  });

  it("never sells more copies than there are", async () => {
    const lines = [{ bookId: 2, quantity: 1 }];
    const results = await Promise.allSettled(
      [1, 2, 3, 4, 5].map((n) => orders.place(newOrder({ code: code(n), lines }))),
    );
    expect(results.filter(({ status }) => status === "fulfilled")).toHaveLength(2);
    expect(await stockOf(2)).toBe(0);
  });
});
