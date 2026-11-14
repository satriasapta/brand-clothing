"use client";

import Link from "next/link";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { Loader2, ShoppingBag } from "lucide-react";
import { useEffect, useMemo, useRef } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useDebounce } from "@/hooks/use-debounce";
import { api, getErrorMessage } from "@/lib/api-client";
import { formatRupiah } from "@/lib/format";
import { toCartPayload, useCartHydrated, useCartStore } from "@/store/cart-store";
import type { CartValidation } from "@/types/api";
import { CartItemRow } from "./cart-item-row";
import { CartSummary } from "./cart-summary";
import { StickyActionBar } from "./sticky-action-bar";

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
  const checkoutRef = useRef<HTMLDivElement>(null);
  const statusByVariant = new Map(query.data?.items.map((line) => [line.variantId, line.status]));
  const itemCount = items.reduce((sum, item) => sum + item.quantity, 0);

  if (!hydrated) {
    return (
      <div className="grid gap-10 lg:grid-cols-[1fr_360px]">
        <div className="space-y-6">
          {[0, 1].map((key) => (
            <div key={key} className="flex gap-5">
              <Skeleton className="aspect-[4/5] w-24 rounded-none sm:w-32" />
              <div className="flex-1 space-y-3">
                <Skeleton className="h-5 w-2/3" />
                <Skeleton className="h-4 w-1/3" />
              </div>
            </div>
          ))}
        </div>
        <Skeleton className="h-64 rounded-xl" />
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="flex flex-col items-start rounded-xl bg-surface px-6 py-10 sm:px-10 sm:py-14">
        <span className="flex size-14 items-center justify-center rounded-full bg-background">
          <ShoppingBag className="size-6" strokeWidth={1.5} aria-hidden />
        </span>
        <p className="mt-5 text-2xl font-semibold tracking-tight">Keranjangmu masih kosong</p>
        <p className="mt-1 text-muted-foreground">Produk yang kamu tambahkan akan muncul di sini.</p>
        <Button asChild size="xl" className="mt-6">
          <Link href="/products">Mulai belanja</Link>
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
  const canCheckout = Boolean(query.data?.isValid) && !isChecking;
  const subtotal = query.data?.subtotal ?? null;

  return (
    <div className="grid gap-10 lg:grid-cols-[1fr_360px] lg:gap-16">
      <section aria-label="Daftar produk di keranjang">
        <ul className="border-t">
          {items.map((item) => (
            <CartItemRow key={item.variantId} item={item} status={statusByVariant.get(item.variantId)} />
          ))}
        </ul>
      </section>
      <CartSummary
        subtotal={subtotal}
        itemCount={itemCount}
        canCheckout={canCheckout}
        isChecking={isChecking}
        blockedReason={blockedReason}
        actionRef={checkoutRef}
      />

      {/* HP: total + checkout selalu terjangkau walau daftar barang panjang. */}
      <StickyActionBar watch={checkoutRef}>
        <div className="flex items-center gap-3">
          <div className="min-w-0 flex-1">
            <p className="text-xs text-muted-foreground">Total ({itemCount} barang)</p>
            <p className="text-base leading-tight font-semibold tabular-nums">
              {subtotal === null ? "—" : formatRupiah(subtotal)}
            </p>
          </div>
          {canCheckout ? (
            <Button asChild size="lg" className="shrink-0 px-8">
              <Link href="/checkout">Checkout</Link>
            </Button>
          ) : (
            <Button size="lg" className="shrink-0 px-8" disabled>
              {isChecking && <Loader2 className="animate-spin" aria-hidden />}
              Checkout
            </Button>
          )}
        </div>
      </StickyActionBar>
    </div>
  );
}
