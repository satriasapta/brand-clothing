import type { Metadata } from "next";
import { CheckoutForm } from "@/components/shop/checkout-form";

export const metadata: Metadata = {
  title: "Checkout",
  robots: { index: false },
};

export default function CheckoutPage() {
  return (
    <div className="container-shop max-w-[1100px] pt-8 pb-8 sm:pt-12">
      <h1 className="mb-8 text-2xl font-medium sm:text-3xl">Checkout</h1>
      <CheckoutForm />
    </div>
  );
}
