import { ORDER_STATUS_LABELS } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { OrderStatus } from "@/types/api";

/** Warna teks per status; tanpa titik warna-warni agar tidak ramai. */
const TONES: Record<OrderStatus, string> = {
  PENDING_PAYMENT: "border-highlight/40 text-highlight",
  PAID: "border-foreground/25 text-foreground",
  PROCESSING: "border-foreground/25 text-foreground",
  SHIPPED: "border-foreground bg-foreground text-background",
  COMPLETED: "border-success/40 text-success",
  EXPIRED: "border-border text-muted-foreground",
  CANCELLED: "border-destructive/40 text-destructive",
};

export function OrderStatusBadge({ status, className }: { status: OrderStatus; className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex h-6 items-center border px-2 text-[11px] font-medium tracking-wide whitespace-nowrap uppercase",
        TONES[status],
        className,
      )}
    >
      {ORDER_STATUS_LABELS[status]}
    </span>
  );
}
