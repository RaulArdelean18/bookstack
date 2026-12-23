"use client";

import Link from "next/link";
import { MAX_LINES, quantityOf, setQuantity } from "../cart/cart";
import { updateCart, useCart } from "../cart/useCart";

/** Button that puts one more copy of a book in the cart, up to the number in stock. */
export function AddToCart({ bookId, stock }: { bookId: number; stock: number }) {
  const cart = useCart();
  const quantity = quantityOf(cart ?? [], bookId);
  const full = quantity === 0 && cart?.length === MAX_LINES;

  function add() {
    updateCart((lines) => {
      const current = quantityOf(lines, bookId);
      return current < stock ? setQuantity(lines, bookId, current + 1) : lines;
    });
  }

  return (
    <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2">
      <button
        type="button"
        onClick={add}
        disabled={cart === null || full || quantity >= stock}
        className="h-12 rounded-xs bg-button px-7 font-bold text-on-button disabled:opacity-50"
      >
        Add to cart
      </button>
      <p role="status" className="text-muted">
        {full && "Your cart is full."}
        {quantity > 0 && (
          <Link href="/cart" className="underline underline-offset-4 hover:text-accent">
            {quantity >= stock && stock > 1 ? `All ${stock}` : quantity} in your cart
          </Link>
        )}
      </p>
    </div>
  );
}
