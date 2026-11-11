"use client";

import Link from "next/link";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { useEffect, useMemo } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useDebounce } from "@/hooks/use-debounce";
import { api, getErrorMessage } from "@/lib/api-client";
import { toCartPayload, useCartHydrated, useCartStore } from "@/store/cart-store";
import type { CartValidation } from "@/types/api";
import { CartItemRow } from "./cart-item-row";
import { CartSummary } from "./cart-summary";

/** Query validasi keranjang ke server (dipakai halaman keranjang & checkout). */
export function useCartValidation() {
  const hydrated = useCartHydrated();
  const items = useCartStore((state) => state.items);
  const payload = useMemo(() => toCartPayload(items), [items]);
  const debouncedPayload = useDebounce(payload, 300);

  const query = useQuery({
    queryKey: ["cart-validate", debouncedPayload],
    queryFn: ({ signal }) => api.post<CartValidation>("/cart/validate", { items: debouncedPayload }, { signal }),
    enabled: hydrated && debouncedPayload.length > 0,
    placeholderData: keepPreviousData,
    staleTime: 0,
  });

  const syncFromServer = useCartStore((state) => state.syncFromServer);
  useEffect(() => {
    if (!query.data) return;
    const adjusted = syncFromServer(query.data.items);
    for (const line of adjusted) {
      toast.info("Jumlah disesuaikan dengan stok", {
        id: `adjust-${line.variantId}`,
        description: `${line.productName} (${line.size}/${line.color}): tersedia ${line.quantity} pcs.`,
      });
    }
  }, [query.data, syncFromServer]);

  const isStale = payload !== debouncedPayload;
  return { hydrated, items, query, isStale };
}

export function CartView() {
  const { hydrated, items, query, isStale } = useCartValidation();
  const statusByVariant = new Map(query.data?.items.map((line) => [line.variantId, line.status]));
  const itemCount = items.reduce((sum, item) => sum + item.quantity, 0);

  if (!hydrated) {
    return (
      <div className="grid gap-10 lg:grid-cols-[1fr_360px]">
        <div className="space-y-6">
          {[0, 1].map((key) => (
            <div key={key} className="flex gap-6">
              <Skeleton className="h-32 w-24 sm:h-40 sm:w-32" />
              <div className="flex-1 space-y-3">
                <Skeleton className="h-5 w-2/3" />
                <Skeleton className="h-4 w-1/3" />
              </div>
            </div>
          ))}
        </div>
        <Skeleton className="h-64" />
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="border-t border-foreground py-10">
        <p className="text-xl font-semibold tracking-tight">Keranjangmu masih kosong.</p>
        <p className="mt-1 text-muted-foreground">Produk yang kamu tambahkan akan muncul di sini.</p>
        <Button asChild size="lg" className="mt-6">
          <Link href="/products">Lihat produk</Link>
        </Button>
      </div>
    );
  }

  const hasBlockedItems = query.data?.items.some(
    (line) => line.status === "OUT_OF_STOCK" || line.status === "UNAVAILABLE",
  );
  const blockedReason = query.isError
    ? getErrorMessage(query.error, "Gagal memeriksa stok. Muat ulang halaman.")
    : hasBlockedItems
      ? "Hapus produk yang ditandai merah untuk melanjutkan."
      : null;
  const isChecking = query.isFetching || isStale;

  return (
    <div className="grid gap-12 lg:grid-cols-[1fr_360px] lg:gap-16">
      <section aria-label="Daftar produk di keranjang">
        <ul className="border-t border-foreground">
          {items.map((item) => (
            <CartItemRow key={item.variantId} item={item} status={statusByVariant.get(item.variantId)} />
          ))}
        </ul>
      </section>
      <CartSummary
        subtotal={query.data?.subtotal ?? null}
        itemCount={itemCount}
        canCheckout={Boolean(query.data?.isValid)}
        isChecking={isChecking}
        blockedReason={blockedReason}
      />
    </div>
  );
}
