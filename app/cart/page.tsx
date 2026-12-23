import type { Metadata } from "next";
import { Cart } from "@/src/ui/components/Cart";

export const metadata: Metadata = { title: "Your cart | Bookstack" };

export default function CartPage() {
  return <Cart />;
}
