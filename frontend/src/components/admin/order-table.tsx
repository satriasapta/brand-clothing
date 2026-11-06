"use client";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { Search } from "lucide-react";
import { useState } from "react";
import { OrderStatusBadge } from "@/components/shop/order-status-badge";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useDebounce } from "@/hooks/use-debounce";
import { api, toQueryString } from "@/lib/api-client";
import { ORDER_STATUS_LABELS, formatDateWIB, formatRupiah } from "@/lib/format";
import type { AdminOrderListItem, OrderStatus } from "@/types/api";
import { AdminPagination, EmptyState, ErrorState, Pill, SectionCard } from "./admin-ui";

const ALL = "all";
const PAGE_SIZE = 20;
const STATUSES = Object.keys(ORDER_STATUS_LABELS) as OrderStatus[];

function isOrderStatus(value: string | null): value is OrderStatus {
  return value !== null && (STATUSES as string[]).includes(value);
}

export function OrderTable() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const initialStatus = searchParams.get("status");

  const [status, setStatus] = useState<string>(isOrderStatus(initialStatus) ? initialStatus : ALL);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const debouncedSearch = useDebounce(search.trim(), 300);

  const params = {
    status: status === ALL ? undefined : status,
    search: debouncedSearch,
    page,
    limit: PAGE_SIZE,
  };
  const query = useQuery({
    queryKey: ["admin-orders", params],
    queryFn: ({ signal }) => api.getPaginated<AdminOrderListItem>(`/admin/orders${toQueryString(params)}`, { signal }),
    placeholderData: keepPreviousData,
  });

  function changeStatus(value: string) {
    setStatus(value);
    setPage(1);
    router.replace(`${pathname}${toQueryString({ status: value === ALL ? undefined : value })}`, { scroll: false });
  }

  return (
    <>
      <div className="mb-4 flex flex-col gap-2 sm:flex-row">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={search}
            onChange={(event) => {
              setSearch(event.target.value);
              setPage(1);
            }}
            placeholder="Cari no. pesanan, nama, atau nomor HP"
            className="h-10 bg-background pl-9"
            aria-label="Cari pesanan"
          />
        </div>
        <Select value={status} onValueChange={changeStatus}>
          <SelectTrigger className="h-10 w-full bg-background sm:w-56" aria-label="Filter status">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={ALL}>Semua status</SelectItem>
            {STATUSES.map((value) => (
              <SelectItem key={value} value={value}>
                {ORDER_STATUS_LABELS[value]}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <SectionCard contentClassName="p-0">
        {query.isError ? (
          <div className="p-5">
            <ErrorState error={query.error} onRetry={() => void query.refetch()} />
          </div>
        ) : query.data && query.data.data.length === 0 ? (
          <EmptyState title="Tidak ada pesanan" description="Belum ada pesanan yang cocok dengan filter." />
        ) : (
          <>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="pl-5">No. Pesanan</TableHead>
                  <TableHead>Tanggal</TableHead>
                  <TableHead>Pembeli</TableHead>
                  <TableHead className="text-right">Total</TableHead>
                  <TableHead>Kurir</TableHead>
                  <TableHead className="pr-5">Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody className={query.isPlaceholderData ? "opacity-60" : undefined}>
                {query.isPending &&
                  [0, 1, 2, 3].map((key) => (
                    <TableRow key={key}>
                      <TableCell colSpan={6} className="px-5">
                        <div className="h-8 animate-pulse rounded bg-muted" />
                      </TableCell>
                    </TableRow>
                  ))}
                {query.data?.data.map((order) => (
                  <TableRow key={order.id} className="cursor-pointer" onClick={() => router.push(`/admin/orders/${order.id}`)}>
                    <TableCell className="pl-5 font-medium">
                      <Link href={`/admin/orders/${order.id}`} className="hover:underline" onClick={(event) => event.stopPropagation()}>
                        {order.orderNumber}
                      </Link>
                      {order.trackingNumber && <p className="font-mono text-xs text-muted-foreground">{order.trackingNumber}</p>}
                    </TableCell>
                    <TableCell className="text-muted-foreground">{formatDateWIB(order.createdAt)}</TableCell>
                    <TableCell>
                      <p>{order.customerName}</p>
                      <p className="text-xs text-muted-foreground">{order.customerPhone}</p>
                    </TableCell>
                    <TableCell className="text-right tabular-nums">{formatRupiah(order.grandTotal)}</TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <span>
                          {order.courierName} <span className="text-muted-foreground">{order.courierServiceName}</span>
                        </span>
                        {order.isFallbackShipping && <Pill tone="warning">Fallback</Pill>}
                      </div>
                    </TableCell>
                    <TableCell className="pr-5">
                      <OrderStatusBadge status={order.status} />
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
            <AdminPagination meta={query.data?.meta} onPageChange={setPage} />
          </>
        )}
      </SectionCard>
    </>
  );
}
