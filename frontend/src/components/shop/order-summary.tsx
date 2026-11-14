import type { ReactNode } from "react";
import { formatRupiah } from "@/lib/format";
import { cn } from "@/lib/utils";
import { ProductImageBox } from "./product-card";

export interface SummaryLine {
  key: string;
  name: string;
  variant: string;
  imageUrl: string | null;
  quantity: number;
  lineTotal: number;
}

/** Ringkasan item + subtotal, ongkir, total (checkout & halaman status pesanan). */
export function OrderSummary({
  lines,
  subtotal,
  shippingCost,
  shippingLabel,
  total,
  footer,
  className,
}: {
  lines: SummaryLine[];
  subtotal: number;
  /** null = belum dihitung */
  shippingCost: number | null;
  shippingLabel?: string;
  total: number | null;
  footer?: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("space-y-6", className)}>
      <ul className="space-y-4">
        {lines.map((line) => (
          <li key={line.key} className="flex gap-4">
            <ProductImageBox src={line.imageUrl} alt="" sizes="64px" className="h-20 w-16 shrink-0 rounded-md" />
            <div className="min-w-0 flex-1 text-sm">
              <p className="font-medium leading-snug">{line.name}</p>
              <p className="text-muted-foreground">{line.variant}</p>
              <p className="text-muted-foreground">Jumlah: {line.quantity}</p>
            </div>
            <p className="text-sm whitespace-nowrap tabular-nums">{formatRupiah(line.lineTotal)}</p>
          </li>
        ))}
      </ul>

      <dl className="space-y-3 border-t border-foreground/15 pt-5 text-[15px]">
        <div className="flex justify-between gap-4">
          <dt>Subtotal</dt>
          <dd className="tabular-nums">{formatRupiah(subtotal)}</dd>
        </div>
        <div className="flex justify-between gap-4">
          <dt>
            Ongkos kirim
            {shippingLabel && <span className="block text-sm text-muted-foreground">{shippingLabel}</span>}
          </dt>
          <dd className={cn("tabular-nums", shippingCost === null && "text-muted-foreground")}>
            {shippingCost === null ? "—" : formatRupiah(shippingCost)}
          </dd>
        </div>
        <div className="flex justify-between gap-4 border-t border-foreground/15 pt-4 text-base font-semibold">
          <dt>Total</dt>
          <dd className="tabular-nums">{total === null ? "—" : formatRupiah(total)}</dd>
        </div>
      </dl>

      {footer}
    </div>
  );
}
