import type { Metadata } from "next";
import { OrderHistory } from "@/components/account/order-history";

export const metadata: Metadata = { title: "Pesanan" };

export default function AccountOrdersPage() {
  return (
    <section aria-labelledby="orders-title">
      <h1 id="orders-title" className="mb-5 text-xl font-semibold tracking-tight">
        Pesanan
      </h1>
      <OrderHistory />
    </section>
  );
}
