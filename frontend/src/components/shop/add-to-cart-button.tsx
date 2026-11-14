"use client";

import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useCartStore } from "@/store/cart-store";
import type { ProductDetail, ProductVariant } from "@/types/api";

export function AddToCartButton({
  product,
  variant,
  quantity,
  onRequireSelection,
  size = "xl",
  label = "Tambah ke keranjang",
  className,
}: {
  product: ProductDetail;
  variant: ProductVariant | undefined;
  quantity: number;
  /** Dipanggil jika pembeli belum memilih ukuran/warna. */
  onRequireSelection: () => void;
  size?: "lg" | "xl";
  label?: string;
  className?: string;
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

    const goToCart = { label: "Lihat keranjang", onClick: () => router.push("/cart") };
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
    <Button size={size} className={cn("w-full", className)} disabled={soldOut} onClick={handleClick}>
      {soldOut ? "Stok habis" : label}
    </Button>
  );
}
