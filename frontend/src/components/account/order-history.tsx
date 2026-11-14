"use client";

import Link from "next/link";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { OrderStatusBadge } from "@/components/shop/order-status-badge";
import { ProductImageBox } from "@/components/shop/product-card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { accountKeys } from "@/lib/account";
import { api, getErrorMessage, toQueryString } from "@/lib/api-client";
import { formatDateWIB, formatRupiah } from "@/lib/format";
import type { AccountOrder } from "@/types/api";

const PAGE_SIZE = 10;

function orderHref(order: AccountOrder): string {
  return `/orders/${encodeURIComponent(order.orderNumber)}${toQueryString({ token: order.accessToken })}`;
}

function OrderRow({ order }: { order: AccountOrder }) {
  const names = order.items.map((item) => `${item.productName} (${item.size}/${item.color}) ×${item.quantity}`);
  if (order.moreItems > 0) names.push(`+${order.moreItems} produk lain`);

  return (
    <li className="border-b py-5">
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <Link href={orderHref(order)} className="font-medium tabular-nums hover:underline">
            {order.orderNumber}
          </Link>
          <OrderStatusBadge status={order.status} />
        </div>
        <p className="text-sm text-muted-foreground">{formatDateWIB(order.createdAt, false)}</p>
      </div>

      <div className="mt-4 flex gap-4">
        <div className="flex shrink-0 gap-1.5">
          {order.items.slice(0, 2).map((item, index) => (
            <ProductImageBox
              key={`${item.productName}-${index}`}
              src={item.imageUrl}
              alt=""
              sizes="64px"
              className="h-20 w-16 rounded-md"
            />
          ))}
        </div>
        <div className="min-w-0 flex-1 text-sm">
          <p className="leading-6 text-foreground/80">{names.join(", ")}</p>
          <p className="mt-2 font-medium">
            {formatRupiah(order.grandTotal)}{" "}
            <span className="font-normal text-muted-foreground">· {order.itemCount} barang</span>
          </p>
          <Link href={orderHref(order)} className="link-underline mt-2 inline-block">
            {order.status === "PENDING_PAYMENT"
              ? "Selesaikan pembayaran"
              : order.trackingNumber
                ? "Lacak pesanan"
                : "Lihat rincian"}
          </Link>
        </div>
      </div>
    </li>
  );
}

export function OrderHistory() {
  const [page, setPage] = useState(1);
  const query = useQuery({
    queryKey: accountKeys.orders(page),
    queryFn: ({ signal }) =>
      api.getPaginated<AccountOrder>(`/account/orders${toQueryString({ page, limit: PAGE_SIZE })}`, { signal }),
    placeholderData: keepPreviousData,
  });

  if (query.isPending) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-28 w-full" />
        <Skeleton className="h-28 w-full" />
      </div>
    );
  }

  if (query.isError) {
    return (
      <p className="text-destructive" role="alert">
        {getErrorMessage(query.error, "Riwayat pesanan tidak dapat dimuat.")}
      </p>
    );
  }

  const { data: orders, meta } = query.data;

  if (orders.length === 0) {
    return (
      <div className="border-t py-8">
        <p className="font-medium">Belum ada pesanan di akun ini.</p>
        <p className="mt-1 max-w-md text-[15px] text-muted-foreground">
          Pesanan yang dibuat saat kamu masuk akan tercatat di sini. Pesanan lama tanpa akun tetap bisa dicek lewat{" "}
          <Link href="/orders/lookup" className="link-underline text-foreground">
            Cek Pesanan
          </Link>
          .
        </p>
        <Button asChild size="lg" className="mt-6">
          <Link href="/products">Lihat produk</Link>
        </Button>
      </div>
    );
  }

  return (
    <div>
      <ul className="border-t">
        {orders.map((order) => (
          <OrderRow key={order.orderNumber} order={order} />
        ))}
      </ul>
      {meta.totalPages > 1 && (
        <div className="mt-6 flex items-center justify-between text-sm">
          <Button variant="outline" size="lg" disabled={page <= 1 || query.isFetching} onClick={() => setPage(page - 1)}>
            Lebih baru
          </Button>
          <span className="text-muted-foreground">
            Halaman {meta.page} dari {meta.totalPages}
          </span>
          <Button
            variant="outline"
            size="lg"
            disabled={page >= meta.totalPages || query.isFetching}
            onClick={() => setPage(page + 1)}
          >
            Lebih lama
          </Button>
        </div>
      )}
    </div>
  );
}
