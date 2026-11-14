import type { Metadata } from "next";
import { CartView } from "@/components/shop/cart-view";
import { ProductRail } from "@/components/shop/product-grid";
import { Reveal } from "@/components/shop/reveal";
import { serverGetPaginated } from "@/lib/api-server";
import type { ProductSummary } from "@/types/api";

export const metadata: Metadata = {
  title: "Keranjang",
  robots: { index: false },
};

/** Produk terbaru sebagai ajakan lanjut melihat-lihat; gagal memuat tidak mengganggu keranjang. */
async function getSuggestions(): Promise<ProductSummary[]> {
  try {
    return (await serverGetPaginated<ProductSummary>("/products?sort=newest&limit=8")).data;
  } catch {
    return [];
  }
}

export default async function CartPage() {
  const suggestions = await getSuggestions();

  return (
    <div className="container-shop max-w-[1180px] pt-8 pb-8 sm:pt-12">
      <h1 className="heading-display mb-6 text-3xl sm:mb-8 sm:text-4xl">Keranjang</h1>
      <CartView />

      {suggestions.length > 0 && (
        <Reveal className="pt-16 lg:pt-24">
          <ProductRail title="Mungkin kamu suka" titleId="cart-suggestions-title" products={suggestions} />
        </Reveal>
      )}
    </div>
  );
}
