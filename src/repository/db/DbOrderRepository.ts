import { asc, eq, inArray, sql } from "drizzle-orm";
import type { NewOrder, Order } from "../../domain/Order";
import { createOrder } from "../createOrder";
import type { OrderRepository } from "../OrderRepository";
import type { Database } from "./connection";
import { run } from "./run";
import { books, orderItems, orders } from "./schema";

/** Keeps orders in Postgres. Used when REPO_TYPE is DATABASE. */
export class DbOrderRepository implements OrderRepository {
  /** @param db the database to use */
  constructor(private readonly db: Database) {}

  async place(order: NewOrder): Promise<Order> {
    const bookIds = order.lines.map(({ bookId }) => bookId);
    return run("place order", () =>
      this.db.transaction(async (tx) => {
        // Locks the books until the end, so another order has to wait and then sees the new
        // stock. Always locking in id order means two orders cannot block each other.
        const locked = await tx
          .select({
            id: books.id,
            title: books.title,
            priceCents: books.priceCents,
            stock: books.stock,
          })
          .from(books)
          .where(inArray(books.id, bookIds))
          .orderBy(asc(books.id))
          .for("update");

        // Checked after locking, because the same order may have been sent twice at once.
        const existing = await selectOrder(tx, order.code);
        if (existing) return existing;

        const created = createOrder(order, locked);
        for (const { bookId, quantity } of created.items) {
          await tx
            .update(books)
            .set({ stock: sql`${books.stock} - ${quantity}` })
            .where(eq(books.id, bookId));
        }
        const { items, customer, createdAt, ...values } = created;
        const [{ id }] = await tx
          .insert(orders)
          .values({ ...values, ...customer, createdAt: new Date(createdAt) })
          .returning({ id: orders.id });
        await tx.insert(orderItems).values(items.map((item) => ({ ...item, orderId: id })));
        return { ...created, id };
      }),
    );
  }

  async findByCode(code: string): Promise<Order | null> {
    return run("find order", () => selectOrder(this.db, code));
  }
}

/** Loads an order and its items. Also works inside a transaction. */
async function selectOrder(db: Database, code: string): Promise<Order | null> {
  const [row] = await db.select().from(orders).where(eq(orders.code, code));
  if (!row) return null;
  const items = await db
    .select({
      bookId: orderItems.bookId,
      title: orderItems.title,
      quantity: orderItems.quantity,
      unitPriceCents: orderItems.unitPriceCents,
    })
    .from(orderItems)
    .where(eq(orderItems.orderId, row.id))
    .orderBy(asc(orderItems.bookId));
  const { name, email, street, city, postalCode, country, createdAt, ...order } = row;
  return {
    ...order,
    customer: { name, email, street, city, postalCode, country },
    items,
    createdAt: createdAt.toISOString(),
  };
}
