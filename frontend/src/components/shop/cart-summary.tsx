"use client";

import Link from "next/link";
import { Loader2 } from "lucide-react";
import type { RefObject } from "react";
import { Button } from "@/components/ui/button";
import { formatRupiah } from "@/lib/format";

export function CartSummary({
  subtotal,
  itemCount,
  canCheckout,
  isChecking,
  blockedReason,
  actionRef,
}: {
  subtotal: number | null;
  itemCount: number;
  canCheckout: boolean;
  isChecking: boolean;
  blockedReason?: string | null;
  /** Pembungkus tombol checkout; dipantau bar bawah di HP. */
  actionRef?: RefObject<HTMLDivElement | null>;
}) {
  return (
    <aside
      className="rounded-xl bg-surface p-5 transition-[top] duration-300 ease-smooth sm:p-6 lg:sticky lg:self-start"
      style={{ top: "calc(var(--header-offset) + 1.5rem)" }}
      aria-label="Ringkasan belanja"
    >
      <h2 className="text-xl font-semibold tracking-tight">Ringkasan</h2>
      <dl className="mt-5 space-y-3 text-[15px]">
        <div className="flex justify-between gap-4">
          <dt>Subtotal ({itemCount} barang)</dt>
          <dd className="tabular-nums">{subtotal === null ? "—" : formatRupiah(subtotal)}</dd>
        </div>
        <div className="flex justify-between gap-4">
          <dt>Ongkos kirim</dt>
          <dd className="text-muted-foreground">Dihitung saat checkout</dd>
        </div>
        <div className="flex justify-between gap-4 border-t border-foreground/15 pt-4 text-base font-semibold">
          <dt>Total</dt>
          <dd className="tabular-nums">{subtotal === null ? "—" : formatRupiah(subtotal)}</dd>
        </div>
      </dl>

      {blockedReason && (
        <p className="mt-4 text-sm font-medium text-destructive" role="alert">
          {blockedReason}
        </p>
      )}

      <div ref={actionRef} className="mt-6">
        {canCheckout ? (
          <Button asChild size="xl" className="w-full">
            <Link href="/checkout">Checkout</Link>
          </Button>
        ) : (
          <Button size="xl" className="w-full" disabled>
            {isChecking && <Loader2 className="size-5 animate-spin" aria-hidden />}
            {isChecking ? "Memeriksa stok…" : "Checkout"}
          </Button>
        )}
      </div>
      <p className="mt-4 text-xs leading-5 text-muted-foreground">
        Harga dan stok diperiksa ulang sebelum pembayaran.
      </p>
    </aside>
  );
}
