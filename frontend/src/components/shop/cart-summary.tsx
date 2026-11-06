"use client";

import Link from "next/link";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { formatRupiah } from "@/lib/format";

export function CartSummary({
  subtotal,
  itemCount,
  canCheckout,
  isChecking,
  blockedReason,
}: {
  subtotal: number | null;
  itemCount: number;
  canCheckout: boolean;
  isChecking: boolean;
  blockedReason?: string | null;
}) {
  return (
    <aside className="lg:sticky lg:top-32 lg:self-start" aria-label="Ringkasan belanja">
      <h2 className="text-2xl font-medium">Ringkasan</h2>
      <dl className="mt-6 space-y-3 text-[15px]">
        <div className="flex justify-between gap-4">
          <dt>Subtotal ({itemCount} barang)</dt>
          <dd>{subtotal === null ? "—" : formatRupiah(subtotal)}</dd>
        </div>
        <div className="flex justify-between gap-4">
          <dt>Estimasi ongkos kirim</dt>
          <dd className="text-muted-foreground">Dihitung saat checkout</dd>
        </div>
        <div className="flex justify-between gap-4 border-y py-4 font-medium">
          <dt>Total</dt>
          <dd>{subtotal === null ? "—" : formatRupiah(subtotal)}</dd>
        </div>
      </dl>

      {blockedReason && (
        <p className="mt-4 text-sm font-medium text-destructive" role="alert">
          {blockedReason}
        </p>
      )}

      <div className="mt-6">
        {canCheckout && !isChecking ? (
          <Button asChild size="xl" className="w-full">
            <Link href="/checkout">Checkout</Link>
          </Button>
        ) : (
          <Button size="xl" className="w-full" disabled>
            {isChecking && <Loader2 className="size-5 animate-spin" />}
            {isChecking ? "Memeriksa stok…" : "Checkout"}
          </Button>
        )}
      </div>
      <p className="mt-4 text-center text-xs text-muted-foreground">
        Harga & stok selalu diperiksa ulang sebelum pembayaran.
      </p>
    </aside>
  );
}
