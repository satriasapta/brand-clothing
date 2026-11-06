"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { Clock, PackageCheck, ShoppingCart, Wallet } from "lucide-react";
import { useState } from "react";
import { EmptyState, ErrorState, PageHeader, SectionCard } from "@/components/admin/admin-ui";
import { StatCard } from "@/components/admin/stat-card";
import { OrderStatusBadge } from "@/components/shop/order-status-badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { api } from "@/lib/api-client";
import { formatDateWIB, formatRupiah } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { DashboardRange, DashboardSummary } from "@/types/api";

const RANGES: { value: DashboardRange; label: string }[] = [
  { value: "today", label: "Hari ini" },
  { value: "7d", label: "7 hari" },
  { value: "30d", label: "30 hari" },
  { value: "all", label: "Semua" },
];

export default function AdminDashboardPage() {
  const [range, setRange] = useState<DashboardRange>("30d");

  const query = useQuery({
    queryKey: ["admin-dashboard", range],
    queryFn: ({ signal }) => api.get<DashboardSummary>(`/admin/dashboard/summary?range=${range}`, { signal }),
  });
  const data = query.data;
  const loading = query.isPending;

  return (
    <>
      <PageHeader
        title="Dashboard"
        description="Ringkasan pesanan dan penjualan toko."
        actions={
          <div className="inline-flex rounded-full bg-background p-1 ring-1 ring-foreground/10" role="tablist" aria-label="Rentang waktu">
            {RANGES.map((item) => (
              <button
                key={item.value}
                type="button"
                role="tab"
                aria-selected={range === item.value}
                onClick={() => setRange(item.value)}
                className={cn(
                  "h-8 rounded-full px-3.5 text-sm font-medium transition-colors",
                  range === item.value ? "bg-foreground text-background" : "text-muted-foreground hover:text-foreground",
                )}
              >
                {item.label}
              </button>
            ))}
          </div>
        }
      />

      {query.isError ? (
        <ErrorState error={query.error} onRetry={() => void query.refetch()} />
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard
              label="Total Pesanan"
              icon={ShoppingCart}
              loading={loading}
              value={data ? data.totalOrders.toLocaleString("id-ID") : "—"}
              hint={data ? `${data.paidOrders.toLocaleString("id-ID")} pesanan terbayar` : "Semua status"}
            />
            <StatCard
              label="Total Penjualan"
              icon={Wallet}
              loading={loading}
              value={data ? formatRupiah(data.totalSales) : "—"}
              hint={data ? `Termasuk ongkir: ${formatRupiah(data.totalGross)}` : "Pesanan terbayar, tanpa ongkir"}
            />
            <StatCard
              label="Perlu Diproses"
              icon={PackageCheck}
              href="/admin/orders?status=PAID"
              loading={loading}
              value={data ? data.toProcess.toLocaleString("id-ID") : "—"}
              hint="Dibayar + Diproses (semua waktu)"
            />
            <StatCard
              label="Menunggu Pembayaran"
              icon={Clock}
              href="/admin/orders?status=PENDING_PAYMENT"
              loading={loading}
              value={data ? data.awaitingPayment.toLocaleString("id-ID") : "—"}
              hint="Belum dibayar (semua waktu)"
            />
          </div>

          <SectionCard
            className="mt-6"
            title="Pesanan Terbaru"
            contentClassName="p-0"
            actions={
              <Link href="/admin/orders" className="text-sm font-medium hover:underline">
                Lihat semua
              </Link>
            }
          >
            {data && data.recentOrders.length === 0 ? (
              <EmptyState title="Belum ada pesanan" />
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="pl-5">No. Pesanan</TableHead>
                    <TableHead>Pembeli</TableHead>
                    <TableHead>Tanggal</TableHead>
                    <TableHead className="text-right">Total</TableHead>
                    <TableHead className="pr-5">Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {(data?.recentOrders ?? []).map((order) => (
                    <TableRow key={order.id}>
                      <TableCell className="pl-5 font-medium">
                        <Link href={`/admin/orders/${order.id}`} className="hover:underline">
                          {order.orderNumber}
                        </Link>
                      </TableCell>
                      <TableCell>{order.customerName}</TableCell>
                      <TableCell className="text-muted-foreground">{formatDateWIB(order.createdAt)}</TableCell>
                      <TableCell className="text-right tabular-nums">{formatRupiah(order.grandTotal)}</TableCell>
                      <TableCell className="pr-5">
                        <OrderStatusBadge status={order.status} />
                      </TableCell>
                    </TableRow>
                  ))}
                  {loading &&
                    [0, 1, 2].map((key) => (
                      <TableRow key={key}>
                        <TableCell colSpan={5} className="px-5">
                          <div className="h-5 animate-pulse rounded bg-muted" />
                        </TableCell>
                      </TableRow>
                    ))}
                </TableBody>
              </Table>
            )}
          </SectionCard>
        </>
      )}
    </>
  );
}
