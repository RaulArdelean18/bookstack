import type { Metadata } from "next";
import { Suspense } from "react";
import { OrderDetails } from "@/src/ui/components/OrderDetails";

// The address of an order is private, so it must not reach search engines or other sites.
export const metadata: Metadata = {
  title: "Your order | Bookstack",
  robots: { index: false },
  referrer: "no-referrer",
};

export default function OrderPage({ params }: PageProps<"/orders/[code]">) {
  return (
    <Suspense fallback={<p className="py-16 text-center text-muted">Loading your order…</p>}>
      <OrderDetails params={params} />
    </Suspense>
  );
}
