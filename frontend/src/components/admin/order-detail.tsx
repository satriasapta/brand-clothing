"use client";

import { useQueryClient } from "@tanstack/react-query";
import type { ReactNode } from "react";
import { OrderStatusBadge } from "@/components/shop/order-status-badge";
import { ProductImageBox } from "@/components/shop/product-card";
import { ORDER_STATUS_LABELS, formatDateWIB, formatPaymentType, formatRupiah, formatWeight } from "@/lib/format";
import type { AdminOrderDetail, StatusChangeSource } from "@/types/api";
import { PageHeader, Pill, SectionCard } from "./admin-ui";
import { OrderStatusActions } from "./order-status-actions";
import { TrackingNumberForm } from "./tracking-number-form";

const SOURCE_LABELS: Record<StatusChangeSource, string> = {
  SYSTEM: "Sistem",
  WEBHOOK: "Midtrans",
  ADMIN: "Admin",
  JOB: "Otomatis",
};

function InfoRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="grid grid-cols-[120px_1fr] gap-3 py-1.5 text-sm">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="min-w-0 break-words">{children}</dd>
    </div>
  );
}

export function OrderDetail({ order }: { order: AdminOrderDetail }) {
  const queryClient = useQueryClient();

  function handleSaved(saved: AdminOrderDetail) {
    queryClient.setQueryData(["admin-order", saved.id], saved);
    void queryClient.invalidateQueries({ queryKey: ["admin-orders"] });
    void queryClient.invalidateQueries({ queryKey: ["admin-dashboard"] });
  }

  const canInputTracking = order.status === "PAID" || order.status === "PROCESSING" || order.status === "SHIPPED";

  return (
    <>
      <PageHeader
        backHref="/admin/orders"
        backLabel="Daftar pesanan"
        title={order.orderNumber}
        description={
          <span className="flex flex-wrap items-center gap-2">
            <OrderStatusBadge status={order.status} />
            <span>Dibuat {formatDateWIB(order.createdAt)}</span>
          </span>
        }
        actions={<OrderStatusActions order={order} onSaved={handleSaved} />}
      />

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="space-y-6">
          <SectionCard title={`Item (${order.items.length})`} contentClassName="p-0">
            <ul className="divide-y">
              {order.items.map((item) => (
                <li key={item.id} className="flex gap-4 px-5 py-4">
                  <ProductImageBox src={item.imageUrl} alt={item.productName} sizes="56px" className="size-14 shrink-0 rounded-md" />
                  <div className="min-w-0 flex-1 text-sm">
                    <p className="font-medium">{item.productName}</p>
                    <p className="text-muted-foreground">
                      {item.variantSize} / {item.variantColor}
                      {item.sku && <span> · SKU {item.sku}</span>}
                    </p>
                    <p className="text-muted-foreground">
                      {item.quantity} × {formatRupiah(item.unitPrice)}
                    </p>
                  </div>
                  <p className="text-sm font-medium tabular-nums">{formatRupiah(item.lineTotal)}</p>
                </li>
              ))}
            </ul>
            <dl className="space-y-2 border-t px-5 py-4 text-sm">
              <div className="flex justify-between">
                <dt>Subtotal</dt>
                <dd className="tabular-nums">{formatRupiah(order.subtotal)}</dd>
              </div>
              <div className="flex justify-between">
                <dt>
                  Ongkir{" "}
                  <span className="text-muted-foreground">
                    ({order.courierName} {order.courierServiceName})
                  </span>
                </dt>
                <dd className="tabular-nums">{formatRupiah(order.shippingCost)}</dd>
              </div>
              <div className="flex justify-between border-t pt-2 text-base font-semibold">
                <dt>Total</dt>
                <dd className="tabular-nums">{formatRupiah(order.grandTotal)}</dd>
              </div>
            </dl>
          </SectionCard>

          <SectionCard title="Pembayaran">
            <dl>
              <InfoRow label="Metode">{formatPaymentType(order.paymentType)}</InfoRow>
              <InfoRow label="Status Midtrans">{order.midtransTransactionStatus ?? "-"}</InfoRow>
              <InfoRow label="ID transaksi">
                <span className="font-mono text-xs">{order.midtransTransactionId ?? "-"}</span>
              </InfoRow>
              <InfoRow label="Dibayar">{formatDateWIB(order.paidAt)}</InfoRow>
              <InfoRow label="Batas bayar">{formatDateWIB(order.expiresAt)}</InfoRow>
            </dl>
          </SectionCard>

          <SectionCard title="Riwayat Status">
            <ol className="space-y-0">
              {[...order.statusHistory].reverse().map((entry, index, list) => (
                <li key={entry.id} className="relative flex gap-4 pb-5 last:pb-0">
                  {index < list.length - 1 && <span className="absolute top-3 left-[5px] h-full w-px bg-border" aria-hidden />}
                  <span
                    className={`relative mt-1.5 size-[11px] shrink-0 rounded-full ${index === 0 ? "bg-foreground" : "border-2 border-border bg-background"}`}
                    aria-hidden
                  />
                  <div className="text-sm">
                    <p className="font-medium">
                      {entry.fromStatus && entry.fromStatus !== entry.toStatus
                        ? `${ORDER_STATUS_LABELS[entry.fromStatus]} → ${ORDER_STATUS_LABELS[entry.toStatus]}`
                        : ORDER_STATUS_LABELS[entry.toStatus]}
                    </p>
                    {entry.note && <p className="text-foreground/80">{entry.note}</p>}
                    <p className="text-xs text-muted-foreground">
                      {formatDateWIB(entry.createdAt)} · {SOURCE_LABELS[entry.source]}
                    </p>
                  </div>
                </li>
              ))}
            </ol>
          </SectionCard>
        </div>

        <div className="space-y-6">
          <SectionCard title="Penerima">
            <dl>
              <InfoRow label="Nama">{order.customerName}</InfoRow>
              <InfoRow label="HP">
                <a href={`https://wa.me/62${order.customerPhone.replace(/^0/, "")}`} target="_blank" rel="noopener noreferrer" className="underline-offset-4 hover:underline">
                  {order.customerPhone}
                </a>
              </InfoRow>
              <InfoRow label="Email">{order.customerEmail}</InfoRow>
              <InfoRow label="Alamat">{order.shippingAddress}</InfoRow>
              <InfoRow label="Area">{order.destinationAreaLabel}</InfoRow>
              {order.notes && <InfoRow label="Catatan">{order.notes}</InfoRow>}
            </dl>
          </SectionCard>

          <SectionCard
            title="Pengiriman"
            actions={order.isFallbackShipping ? <Pill tone="warning">Fallback</Pill> : undefined}
          >
            <dl>
              <InfoRow label="Kurir">
                {order.courierName} · {order.courierServiceName}
              </InfoRow>
              <InfoRow label="Estimasi">{order.shippingEtd ?? "-"}</InfoRow>
              <InfoRow label="Berat">
                {formatWeight(order.totalWeightGram)} (ditagih {formatWeight(order.chargeableWeightGram)})
              </InfoRow>
              {order.trackingNumber && (
                <InfoRow label="Resi">
                  <span className="font-mono">{order.trackingNumber}</span>{" "}
                  <span className="text-muted-foreground">({order.trackingCourierCode?.toUpperCase()})</span>
                </InfoRow>
              )}
              {order.shippedAt && <InfoRow label="Dikirim">{formatDateWIB(order.shippedAt)}</InfoRow>}
              {order.completedAt && <InfoRow label="Selesai">{formatDateWIB(order.completedAt)}</InfoRow>}
              {order.cancelledAt && <InfoRow label="Dibatalkan">{formatDateWIB(order.cancelledAt)}</InfoRow>}
            </dl>
          </SectionCard>

          {canInputTracking && (
            <SectionCard
              title={order.status === "SHIPPED" ? "Koreksi Nomor Resi" : "Input Nomor Resi"}
              description={
                order.status === "SHIPPED"
                  ? "Perbaiki resi jika salah input."
                  : "Isi setelah paket diserahkan ke kurir. Status otomatis menjadi Dikirim."
              }
            >
              <TrackingNumberForm key={`${order.trackingNumber}-${order.status}`} order={order} onSaved={handleSaved} />
            </SectionCard>
          )}
        </div>
      </div>
    </>
  );
}
