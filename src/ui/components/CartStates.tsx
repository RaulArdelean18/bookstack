import Link from "next/link";
import { LINK } from "./styles";

const BOX = "rounded-xs bg-surface px-6 py-16 text-center";

/** What the cart and the checkout show when there are no books to list. */
export function CartPlaceholder({
  status,
  onRetry,
}: {
  status: "loading" | "failed" | "ready";
  onRetry: () => void;
}) {
  if (status === "loading") return <p className="py-16 text-muted">Loading your cart…</p>;
  if (status === "failed") {
    return (
      <div className={BOX}>
        <p>The books could not be loaded.</p>
        <button type="button" onClick={onRetry} className={`mt-3 ${LINK}`}>
          Try again
        </button>
      </div>
    );
  }
  return (
    <div className={BOX}>
      <p>Your cart is empty.</p>
      <Link href="/" className={`mt-3 inline-block ${LINK}`}>
        Browse all books
      </Link>
    </div>
  );
}

/** Tells the customer that quantities were lowered. Screen readers announce it. */
export function StockNotice({ show }: { show: boolean }) {
  return (
    <div role="status">
      {show && (
        <p className="mb-6 rounded-xs bg-surface px-4 py-3">
          Some books have fewer copies left than you chose, so your cart was updated.
        </p>
      )}
    </div>
  );
}
