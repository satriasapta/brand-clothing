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
        "inline-flex h-7 items-center rounded-full border px-3 text-xs font-semibold whitespace-nowrap",
        TONES[status],
        className,
      )}
    >
      {ORDER_STATUS_LABELS[status]}
    </span>
  );
}
