"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { CheckCircle2, Clock, Loader2, Package, RefreshCw, Truck, XCircle } from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { siteConfig } from "@/config/site";
import { api, toQueryString } from "@/lib/api-client";
import { formatDateWIB, formatPaymentType } from "@/lib/format";
import type { OrderPublic } from "@/types/api";
import { OrderStatusBadge } from "./order-status-badge";
import { OrderSummary } from "./order-summary";
import { PayNowButton } from "./pay-now-button";
import { TrackingTimeline } from "./tracking-timeline";
import { WhatsAppMessage } from "./whatsapp-button";

const POLL_INTERVAL_MS = 10_000;
const POLL_DURATION_MS = 2 * 60_000;

function StatusPanel({ icon, title, children }: { icon: ReactNode; title: string; children?: ReactNode }) {
  return (
    <div className="rounded-lg bg-surface p-5 sm:p-6">
      <div className="flex items-start gap-4">
        <span className="mt-0.5 shrink-0">{icon}</span>
        <div className="min-w-0 flex-1">
          <h2 className="text-lg font-medium">{title}</h2>
          {children && <div className="mt-2 text-[15px] leading-6 text-foreground/80">{children}</div>}
        </div>
      </div>
    </div>
  );
}

export function OrderStatusView({ initialOrder, token }: { initialOrder: OrderPublic; token: string }) {
  const [pollingExpired, setPollingExpired] = useState(false);

  const query = useQuery({
    queryKey: ["order-public", initialOrder.orderNumber],
    queryFn: ({ signal }) =>
      api.get<OrderPublic>(`/orders/${encodeURIComponent(initialOrder.orderNumber)}${toQueryString({ token })}`, {
        signal,
      }),
    initialData: initialOrder,
    staleTime: 0,
    // Auto-refresh tiap 10 detik selama maksimal 2 menit saat menunggu pembayaran.
    refetchInterval: (q) =>
      q.state.data?.status === "PENDING_PAYMENT" && !pollingExpired ? POLL_INTERVAL_MS : false,
  });
  const order = query.data;

  useEffect(() => {
    const timer = setTimeout(() => setPollingExpired(true), POLL_DURATION_MS);
    return () => clearTimeout(timer);
  }, []);

  const shipping = order.shipping;

  return (
    <div className="grid gap-12 lg:grid-cols-[1fr_400px] lg:gap-16">
      <WhatsAppMessage text={siteConfig.whatsapp.orderMessage(order.orderNumber)} />

      <div className="space-y-8">
        <div>
          <div className="flex flex-wrap items-center gap-3">
            <OrderStatusBadge status={order.status} />
            {query.isFetching && <Loader2 className="size-4 animate-spin text-muted-foreground" aria-label="Memperbarui" />}
          </div>
          <h1 className="mt-4 text-2xl font-medium sm:text-3xl">Pesanan {order.orderNumber}</h1>
          <p className="mt-1 text-muted-foreground">Dibuat {formatDateWIB(order.createdAt)}</p>
        </div>

        {order.status === "PENDING_PAYMENT" && (
          <StatusPanel icon={<Clock className="size-6 text-amber-600" />} title="Menunggu Pembayaran">
            <p>
              Selesaikan pembayaran sebelum <strong className="font-medium text-foreground">{formatDateWIB(order.expiresAt)}</strong>.
              Status akan diperbarui otomatis setelah pembayaran diterima.
            </p>
            <div className="mt-5 flex flex-wrap gap-3">
              {order.payment.canPay && order.payment.redirectUrl && <PayNowButton redirectUrl={order.payment.redirectUrl} />}
              {pollingExpired && (
                <Button variant="outline" size="xl" onClick={() => void query.refetch()} disabled={query.isFetching}>
                  <RefreshCw className={query.isFetching ? "animate-spin" : undefined} /> Perbarui Status
                </Button>
              )}
            </div>
          </StatusPanel>
        )}

        {(order.status === "PAID" || order.status === "PROCESSING") && (
          <StatusPanel icon={<Package className="size-6" />} title="Pesanan sedang diproses">
            <p>
              Pembayaran diterima{order.paidAt ? ` pada ${formatDateWIB(order.paidAt)}` : ""}. Pesananmu sedang kami
              siapkan dan nomor resi akan muncul di halaman ini setelah paket dikirim.
            </p>
          </StatusPanel>
        )}

        {order.status === "SHIPPED" && (
          <StatusPanel icon={<Truck className="size-6" />} title="Pesanan dalam pengiriman">
            <p>Paket sudah diserahkan ke kurir. Lacak perjalanan paketmu di bawah ini.</p>
          </StatusPanel>
        )}

        {order.status === "COMPLETED" && (
          <StatusPanel icon={<CheckCircle2 className="size-6 text-success" />} title="Pesanan selesai">
            <p>Terima kasih sudah berbelanja di {siteConfig.name}!</p>
          </StatusPanel>
        )}

        {order.status === "EXPIRED" && (
          <StatusPanel icon={<XCircle className="size-6 text-muted-foreground" />} title="Pesanan kedaluwarsa">
            <p>Batas waktu pembayaran telah lewat. Silakan buat pesanan baru jika masih ingin membeli.</p>
            <Button asChild size="lg" className="mt-5">
              <Link href="/products">Belanja Lagi</Link>
            </Button>
          </StatusPanel>
        )}

        {order.status === "CANCELLED" && (
          <StatusPanel icon={<XCircle className="size-6 text-destructive" />} title="Pesanan dibatalkan">
            <p>Pesanan ini telah dibatalkan. Hubungi kami jika ada pertanyaan.</p>
          </StatusPanel>
        )}

        {shipping.trackingNumber && (order.status === "SHIPPED" || order.status === "COMPLETED") && (
          <TrackingTimeline
            orderNumber={order.orderNumber}
            token={token}
            trackingNumber={shipping.trackingNumber}
            courierName={shipping.trackingCourierName ?? shipping.courierName}
            fallbackTrackingUrl={shipping.officialTrackingUrl}
          />
        )}

        <div className="grid gap-8 border-t pt-8 sm:grid-cols-2">
          <div>
            <h2 className="font-medium">Alamat Pengiriman</h2>
            <div className="mt-3 space-y-1 text-[15px] text-foreground/80">
              <p className="font-medium text-foreground">{order.customer.name}</p>
              <p>{order.customer.phoneMasked}</p>
              <p>{shipping.address}</p>
              <p>{shipping.areaLabel}</p>
            </div>
          </div>
          <div>
            <h2 className="font-medium">Pengiriman & Pembayaran</h2>
            <dl className="mt-3 space-y-1 text-[15px] text-foreground/80">
              <div>
                <dt className="sr-only">Kurir</dt>
                <dd>
                  {shipping.courierName} · {shipping.serviceName}
                  {shipping.etd && <span className="text-muted-foreground"> ({shipping.etd})</span>}
                </dd>
              </div>
              {shipping.isFallback && <dd className="text-sm text-muted-foreground">Kurir akan dipilihkan oleh toko.</dd>}
              <div>
                <dt className="sr-only">Metode pembayaran</dt>
                <dd>Pembayaran: {formatPaymentType(order.payment.paymentType)}</dd>
              </div>
            </dl>
          </div>
        </div>
      </div>

      <aside className="lg:sticky lg:top-32 lg:self-start" aria-label="Rincian pesanan">
        <h2 className="text-2xl font-medium">Rincian Pesanan</h2>
        <OrderSummary
          className="mt-6"
          lines={order.items.map((item, index) => ({
            key: `${item.productName}-${index}`,
            name: item.productName,
            variant: `${item.size} / ${item.color}`,
            imageUrl: item.imageUrl,
            quantity: item.quantity,
            lineTotal: item.lineTotal,
          }))}
          subtotal={order.subtotal}
          shippingCost={order.shippingCost}
          shippingLabel={`${shipping.courierName} ${shipping.serviceName}`}
          total={order.grandTotal}
        />
      </aside>
    </div>
  );
}
