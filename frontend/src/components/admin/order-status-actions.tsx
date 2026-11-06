"use client";

import { useMutation } from "@tanstack/react-query";
import { CheckCircle2, Loader2, PackageOpen, XCircle } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { api, getErrorMessage } from "@/lib/api-client";
import { ORDER_STATUS_LABELS } from "@/lib/format";
import type { AdminOrderDetail, OrderStatus } from "@/types/api";

type AdminTarget = Extract<OrderStatus, "PROCESSING" | "COMPLETED" | "CANCELLED">;

const CONFIRM_COPY: Record<AdminTarget, { title: string; description: string; action: string }> = {
  PROCESSING: {
    title: "Proses pesanan ini?",
    description: "Status berubah menjadi Diproses. Kemas paket lalu input nomor resi setelah diserahkan ke kurir.",
    action: "Proses",
  },
  COMPLETED: {
    title: "Tandai pesanan selesai?",
    description: "Lakukan setelah paket diterima pembeli. Status Selesai tidak dapat diubah lagi.",
    action: "Tandai Selesai",
  },
  CANCELLED: {
    title: "Batalkan pesanan ini?",
    description: "Stok produk akan dikembalikan. Pesanan yang dibatalkan tidak dapat diaktifkan lagi.",
    action: "Batalkan Pesanan",
  },
};

/** Tombol aksi status sesuai state machine (CONTEXT.md 2.4). */
export function OrderStatusActions({
  order,
  onSaved,
}: {
  order: AdminOrderDetail;
  onSaved: (order: AdminOrderDetail) => void;
}) {
  const [target, setTarget] = useState<AdminTarget | null>(null);
  const [note, setNote] = useState("");

  const mutation = useMutation({
    mutationFn: (status: AdminTarget) =>
      api.patch<AdminOrderDetail>(`/admin/orders/${order.id}/status`, { status, note: note.trim() || null }),
    onSuccess: (saved) => {
      toast.success(`Status pesanan: ${ORDER_STATUS_LABELS[saved.status]}`);
      onSaved(saved);
      setTarget(null);
      setNote("");
    },
    onError: (error) => {
      toast.error(getErrorMessage(error));
      setTarget(null);
    },
  });

  const canProcess = order.status === "PAID";
  const canComplete = order.status === "SHIPPED";
  const canCancel = order.status === "PENDING_PAYMENT" || order.status === "PAID" || order.status === "PROCESSING";
  const isPaid = order.status === "PAID" || order.status === "PROCESSING";

  if (!canProcess && !canComplete && !canCancel) return null;

  const copy = target ? CONFIRM_COPY[target] : null;

  return (
    <>
      <div className="flex flex-wrap gap-2">
        {canProcess && (
          <Button onClick={() => setTarget("PROCESSING")}>
            <PackageOpen /> Proses
          </Button>
        )}
        {canComplete && (
          <Button onClick={() => setTarget("COMPLETED")}>
            <CheckCircle2 /> Selesai
          </Button>
        )}
        {canCancel && (
          <Button variant="outline" className="text-destructive hover:text-destructive" onClick={() => setTarget("CANCELLED")}>
            <XCircle /> Batalkan
          </Button>
        )}
      </div>

      <AlertDialog open={target !== null} onOpenChange={(open) => !open && !mutation.isPending && setTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{copy?.title}</AlertDialogTitle>
            <AlertDialogDescription>{copy?.description}</AlertDialogDescription>
          </AlertDialogHeader>
          {target === "CANCELLED" && isPaid && (
            <p className="rounded-md bg-amber-50 px-3 py-2.5 text-sm font-medium text-amber-800">
              Pesanan ini sudah dibayar. Pengembalian dana dilakukan manual di luar sistem.
            </p>
          )}
          <Textarea
            value={note}
            onChange={(event) => setNote(event.target.value)}
            maxLength={300}
            rows={2}
            placeholder="Catatan (opsional)"
            aria-label="Catatan perubahan status"
          />
          <AlertDialogFooter>
            <AlertDialogCancel disabled={mutation.isPending}>Kembali</AlertDialogCancel>
            <AlertDialogAction
              className={target === "CANCELLED" ? "bg-destructive text-white hover:bg-destructive/90" : undefined}
              disabled={mutation.isPending}
              onClick={(event) => {
                event.preventDefault();
                if (target) mutation.mutate(target);
              }}
            >
              {mutation.isPending && <Loader2 className="animate-spin" />}
              {copy?.action}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
