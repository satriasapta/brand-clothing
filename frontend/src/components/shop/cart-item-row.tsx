"use client";

import Link from "next/link";
import { Minus, Plus, Trash2 } from "lucide-react";
import { formatRupiah } from "@/lib/format";
import { cn } from "@/lib/utils";
import { MAX_ITEM_QUANTITY, useCartStore, type CartItem } from "@/store/cart-store";
import type { CartLineStatus } from "@/types/api";
import { ProductImageBox } from "./product-card";

const STATUS_MESSAGES: Partial<Record<CartLineStatus, string>> = {
  OUT_OF_STOCK: "Stok habis — hapus produk ini untuk melanjutkan.",
  UNAVAILABLE: "Produk tidak tersedia lagi — hapus untuk melanjutkan.",
};

export function CartItemRow({ item, status }: { item: CartItem; status?: CartLineStatus }) {
  const updateQuantity = useCartStore((state) => state.updateQuantity);
  const removeItem = useCartStore((state) => state.removeItem);
  const blocked = status === "OUT_OF_STOCK" || status === "UNAVAILABLE";
  const maxQuantity = Math.max(1, Math.min(item.stock, MAX_ITEM_QUANTITY));

  return (
    <li className={cn("flex gap-4 border-b py-6 first:pt-0 sm:gap-6", blocked && "text-muted-foreground")}>
      <Link href={`/products/${item.slug}`} className="shrink-0">
        <ProductImageBox
          src={item.imageUrl}
          alt={item.name}
          sizes="160px"
          className={cn("size-28 rounded-md sm:size-40", blocked && "opacity-50")}
        />
      </Link>

      <div className="flex min-w-0 flex-1 flex-col">
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0">
            <Link href={`/products/${item.slug}`} className="font-medium leading-snug hover:underline">
              {item.name}
            </Link>
            <p className="mt-0.5 text-[15px] text-muted-foreground">
              {item.size} / {item.color}
            </p>
            <p className="mt-0.5 text-[15px] text-muted-foreground">{formatRupiah(item.unitPrice)} / pcs</p>
          </div>
          <p className="font-medium whitespace-nowrap">{blocked ? "—" : formatRupiah(item.unitPrice * item.quantity)}</p>
        </div>

        {blocked && (
          <p className="mt-2 text-sm font-medium text-destructive" role="alert">
            {STATUS_MESSAGES[status as CartLineStatus]}
          </p>
        )}

        <div className="mt-auto flex items-center gap-3 pt-4">
          {!blocked && (
            <div className="flex h-10 items-center rounded-full border" aria-label={`Jumlah ${item.name}`}>
              <button
                type="button"
                className="flex size-10 items-center justify-center rounded-full disabled:opacity-30"
                onClick={() => updateQuantity(item.variantId, item.quantity - 1)}
                disabled={item.quantity <= 1}
                aria-label="Kurangi jumlah"
              >
                <Minus className="size-4" />
              </button>
              <span className="w-7 text-center text-sm font-medium tabular-nums">{item.quantity}</span>
              <button
                type="button"
                className="flex size-10 items-center justify-center rounded-full disabled:opacity-30"
                onClick={() => updateQuantity(item.variantId, item.quantity + 1)}
                disabled={item.quantity >= maxQuantity}
                aria-label="Tambah jumlah"
              >
                <Plus className="size-4" />
              </button>
            </div>
          )}
          <button
            type="button"
            onClick={() => removeItem(item.variantId)}
            className={cn(
              "inline-flex size-10 items-center justify-center rounded-full hover:bg-surface",
              blocked && "bg-foreground text-background hover:bg-foreground/80",
            )}
            aria-label={`Hapus ${item.name}`}
          >
            <Trash2 className="size-[18px]" />
          </button>
        </div>
      </div>
    </li>
  );
}
