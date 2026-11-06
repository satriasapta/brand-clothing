import type { Metadata } from "next";
import { OrderLookupForm } from "@/components/shop/order-lookup-form";

export const metadata: Metadata = {
  title: "Cek Pesanan",
  description: "Cek status pesanan dan nomor resi dengan nomor pesanan dan nomor HP.",
};

export default function OrderLookupPage() {
  return (
    <div className="container-shop flex justify-center pt-12 pb-8 sm:pt-20">
      <div className="w-full max-w-md">
        <h1 className="heading-display text-5xl sm:text-6xl">Cek Pesanan</h1>
        <p className="mt-4 text-[15px] leading-7 text-muted-foreground">
          Masukkan nomor pesanan (contoh: INV-20261105-7K2QX) dan nomor HP yang kamu gunakan saat checkout.
        </p>
        <div className="mt-8">
          <OrderLookupForm />
        </div>
      </div>
    </div>
  );
}
