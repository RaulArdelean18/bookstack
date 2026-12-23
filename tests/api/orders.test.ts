import { InMemoryBookRepository } from "@/src/repository/memory/InMemoryBookRepository";
import { InMemoryOrderRepository } from "@/src/repository/memory/InMemoryOrderRepository";
import { OrderService } from "@/src/service/OrderService";
import { OrderController } from "@/src/ui/api/orderController";
import { OrderValidator } from "@/src/validators/OrderValidator";
import { newBook, newOrder } from "../fixtures";

const onStockChange = jest.fn();
let controller: OrderController;
beforeEach(() => {
  onStockChange.mockClear();
  const books = new InMemoryBookRepository([{ ...newBook({ stock: 2 }), id: 1 }]);
  const orders = new InMemoryOrderRepository(books);
  controller = new OrderController(new OrderService(orders, new OrderValidator()), onStockChange);
});

const send = (body: unknown) =>
  controller.create(
    new Request("http://localhost/api/orders", {
      method: "POST",
      body: typeof body === "string" ? body : JSON.stringify(body),
    }),
  );
const { customer } = newOrder();

describe("POST /api/orders", () => {
  it("places an order and trims the customer's details", async () => {
    const response = await send(newOrder({ customer: { ...customer, name: "  Ana " } }));
    expect(response.status).toBe(201);
    expect(await response.json()).toMatchObject({ id: 1, totalCents: 1000, customer: { name: "Ana" } });
    expect(onStockChange).toHaveBeenCalledWith([1]);
  });
  it("ignores prices sent by the browser", async () => {
    const response = await send({ ...newOrder(), totalCents: 1 });
    expect((await response.json()).totalCents).toBe(1000);
  });
  it("answers 409 with the copies that are left", async () => {
    const response = await send(newOrder({ lines: [{ bookId: 1, quantity: 3 }] }));
    expect(response.status).toBe(409);
    expect((await response.json()).books).toEqual([{ bookId: 1, available: 2 }]);
    expect(onStockChange).not.toHaveBeenCalled();
  });
  it.each([
    ["text that is not JSON", "{"],
    ["an empty body", null],
    ["no books", newOrder({ lines: [] })],
    ["a negative quantity", newOrder({ lines: [{ bookId: 1, quantity: -1 }] })],
    ["the same book twice", newOrder({ lines: [{ bookId: 1, quantity: 1 }, { bookId: 1, quantity: 1 }] })],
    ["an invalid email", newOrder({ customer: { ...customer, email: "ana" } })],
    ["a blank name", newOrder({ customer: { ...customer, name: "  " } })],
    ["a null character", newOrder({ customer: { ...customer, city: "a\0b" } })],
    ["a short code", newOrder({ code: "abc" })],
  ])("rejects %s", async (_name, body) => {
    expect((await send(body)).status).toBe(400);
  });
});

describe("GET /api/orders/:code", () => {
  it("returns the order", async () => {
    await send(newOrder());
    expect(await (await controller.get(newOrder().code)).json()).toMatchObject({ id: 1, customer });
  });
  it("returns 404 for an unknown code", async () => {
    expect((await controller.get("1")).status).toBe(404);
  });
});
