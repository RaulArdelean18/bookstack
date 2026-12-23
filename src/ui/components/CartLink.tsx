"use client";

import Link from "next/link";
import { countItems } from "../cart/cart";
import { useCart } from "../cart/useCart";
import { formatNumber } from "../catalog/format";

/** Link to the cart, with the number of books in it. */
export function CartLink() {
  const count = countItems(useCart() ?? []);
  return (
    <Link
      href="/cart"
      className="flex h-11 items-center gap-2 rounded-xs border border-on-band/30 px-3 font-medium text-on-band"
    >
      Cart
      {count > 0 && (
        <span className="min-w-6 rounded-full bg-gilt px-1.5 text-center text-base leading-6 font-bold text-[#1d1814]">
          {formatNumber(count)}
          <span className="sr-only"> {count === 1 ? "book" : "books"}</span>
        </span>
      )}
    </Link>
  );
}
