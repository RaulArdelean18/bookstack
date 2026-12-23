import Link from "next/link";
import { notFound } from "next/navigation";
import { NotFoundError } from "../../exceptions/NotFoundError";
import { orderService } from "../../service/container";
import { formatNumber, formatPrice } from "../catalog/format";
import { address, formatDate, PAYMENT_LABELS, STATUS_LABELS } from "../orders/format";
import { DottedList, Total } from "./DottedList";
import { LINK } from "./styles";

/** The confirmation of an order, laid out like a receipt. */
export async function OrderDetails({ params }: { params: Promise<{ code: string }> }) {
  const order = await findOrder((await params).code);
  const { customer, items } = order;
  return (
    <article className="receipt mx-auto max-w-xl bg-paper px-5 py-8 text-foreground shadow-lg sm:px-11 sm:py-10">
      <header className="mb-3 border-b-3 border-double border-paper-line pb-4 text-center">
        <h1 className="font-serif text-2xl sm:text-3xl">Thank you for your order</h1>
        <p className="mt-1 text-muted">
          Order no. {formatNumber(order.id)}, placed on {formatDate(order.createdAt)}
        </p>
      </header>
      <DottedList
        rows={items.map(({ title, quantity, unitPriceCents }) => [
          quantity > 1 ? `${title} × ${quantity}` : title,
          formatPrice(unitPriceCents * quantity),
        ])}
      />
      <div className="mt-3 mb-5">
        <Total>{formatPrice(order.totalCents)}</Total>
      </div>
      <DottedList
        rows={[
          ["Deliver to", address(customer)],
          ["Email", customer.email],
          ["Payment", PAYMENT_LABELS[order.payment]],
          ["Status", STATUS_LABELS[order.status]],
        ]}
      />
      <p className="mt-6 mb-3 text-muted">
        Save this page to come back to your order. Anyone with its address can see it.
      </p>
      <Link href="/" className={LINK}>
        Browse all books
      </Link>
    </article>
  );
}

async function findOrder(code: string) {
  try {
    return await orderService.getOrder(code);
  } catch (error) {
    if (error instanceof NotFoundError) notFound();
    throw error;
  }
}
