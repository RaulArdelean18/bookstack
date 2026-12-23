import type { Metadata } from "next";
import { Checkout } from "@/src/ui/components/Checkout";

export const metadata: Metadata = { title: "Checkout | Bookstack" };

export default function CheckoutPage() {
  return <Checkout />;
}
