"use client";

import { useRouter } from "next/navigation";
import { ShoppingBag } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { useCartStore } from "@/store/cart-store";
import type { ProductDetail, ProductVariant } from "@/types/api";

export function AddToCartButton({
  product,
  variant,
  quantity,
  onRequireSelection,
}: {
  product: ProductDetail;
  variant: ProductVariant | undefined;
  quantity: number;
  /** Dipanggil jika pembeli belum memilih ukuran/warna. */
  onRequireSelection: () => void;
}) {
  const router = useRouter();
  const addItem = useCartStore((state) => state.addItem);
  const soldOut = variant !== undefined && variant.stock <= 0;

  function handleClick() {
    if (!variant) {
      onRequireSelection();
      return;
    }

    const result = addItem(
      {
        variantId: variant.id,
        productId: product.id,
        slug: product.slug,
        name: product.name,
        size: variant.size,
        color: variant.color,
        imageUrl: product.images[0]?.url ?? null,
        unitPrice: variant.price,
        stock: variant.stock,
      },
      quantity,
    );

    if (!result.ok) {
      toast.error("Keranjang penuh", { description: "Maksimal 50 produk berbeda dalam satu keranjang." });
      return;
    }

    const goToCart = { label: "Lihat Keranjang", onClick: () => router.push("/cart") };
    if (result.capped) {
      toast.info("Jumlah disesuaikan dengan stok", {
        description: `${product.name} (${variant.size}/${variant.color}) di keranjang: ${result.quantity} pcs.`,
        action: goToCart,
      });
      return;
    }
    toast.success("Ditambahkan ke keranjang", {
      description: `${product.name} · ${variant.size} / ${variant.color} · ${quantity} pcs`,
      action: goToCart,
    });
  }

  return (
    <Button size="xl" className="w-full" disabled={soldOut} onClick={handleClick}>
      <ShoppingBag className="size-5" />
      {soldOut ? "Stok Habis" : "Tambah ke Keranjang"}
    </Button>
  );
}
