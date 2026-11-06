import { ORDER_STATUS_LABELS } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { OrderStatus } from "@/types/api";

const DOT_COLORS: Record<OrderStatus, string> = {
  PENDING_PAYMENT: "bg-amber-500",
  PAID: "bg-blue-600",
  PROCESSING: "bg-violet-600",
  SHIPPED: "bg-sky-500",
  COMPLETED: "bg-emerald-600",
  EXPIRED: "bg-neutral-400",
  CANCELLED: "bg-red-600",
};

export function OrderStatusBadge({ status, className }: { status: OrderStatus; className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex h-7 items-center gap-2 rounded-full border bg-background px-3 text-xs font-medium whitespace-nowrap",
        className,
      )}
    >
      <span className={cn("size-2 rounded-full", DOT_COLORS[status])} aria-hidden />
      {ORDER_STATUS_LABELS[status]}
    </span>
  );
}
