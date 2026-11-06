import type { Metadata } from "next";
import { CartView } from "@/components/shop/cart-view";

export const metadata: Metadata = {
  title: "Keranjang",
  robots: { index: false },
};

export default function CartPage() {
  return (
    <div className="container-shop max-w-[1100px] pt-8 pb-8 sm:pt-12">
      <h1 className="mb-8 text-2xl font-medium sm:text-3xl">Keranjang</h1>
      <CartView />
    </div>
  );
}
