"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { Plus, Search } from "lucide-react";
import { useState } from "react";
import { AdminPagination, EmptyState, ErrorState, PageHeader, Pill, SectionCard } from "@/components/admin/admin-ui";
import { ProductImageBox } from "@/components/shop/product-card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useDebounce } from "@/hooks/use-debounce";
import { api, toQueryString } from "@/lib/api-client";
import { formatRupiah } from "@/lib/format";
import type { AdminCategory, AdminProductListItem } from "@/types/api";

const ALL = "all";
const PAGE_SIZE = 20;

export default function AdminProductsPage() {
  const router = useRouter();
  const [search, setSearch] = useState("");
  const [categoryId, setCategoryId] = useState(ALL);
  const [status, setStatus] = useState(ALL);
  const [page, setPage] = useState(1);
  const debouncedSearch = useDebounce(search.trim(), 300);

  const categoriesQuery = useQuery({
    queryKey: ["admin-categories"],
    queryFn: ({ signal }) => api.get<AdminCategory[]>("/admin/categories", { signal }),
  });

  const params = {
    search: debouncedSearch,
    categoryId: categoryId === ALL ? undefined : categoryId,
    isActive: status === ALL ? undefined : status === "active",
    page,
    limit: PAGE_SIZE,
  };
  const query = useQuery({
    queryKey: ["admin-products", params],
    queryFn: ({ signal }) => api.getPaginated<AdminProductListItem>(`/admin/products${toQueryString(params)}`, { signal }),
    placeholderData: keepPreviousData,
  });

  const resetPage = <T,>(setter: (value: T) => void) => (value: T) => {
    setter(value);
    setPage(1);
  };

  return (
    <>
      <PageHeader
        title="Produk"
        description="Kelola produk, varian, stok, dan gambar."
        actions={
          <Button asChild>
            <Link href="/admin/products/new">
              <Plus /> Tambah Produk
            </Link>
          </Button>
        }
      />

      <div className="mb-4 flex flex-col gap-2 sm:flex-row">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={search}
            onChange={(event) => resetPage(setSearch)(event.target.value)}
            placeholder="Cari nama produk"
            className="h-10 bg-background pl-9"
            aria-label="Cari produk"
          />
        </div>
        <Select value={categoryId} onValueChange={resetPage(setCategoryId)}>
          <SelectTrigger className="h-10 w-full bg-background sm:w-48" aria-label="Filter kategori">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={ALL}>Semua kategori</SelectItem>
            {categoriesQuery.data?.map((category) => (
              <SelectItem key={category.id} value={category.id}>
                {category.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select value={status} onValueChange={resetPage(setStatus)}>
          <SelectTrigger className="h-10 w-full bg-background sm:w-40" aria-label="Filter status">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={ALL}>Semua status</SelectItem>
            <SelectItem value="active">Aktif</SelectItem>
            <SelectItem value="inactive">Nonaktif</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <SectionCard contentClassName="p-0">
        {query.isError ? (
          <div className="p-5">
            <ErrorState error={query.error} onRetry={() => void query.refetch()} />
          </div>
        ) : query.data && query.data.data.length === 0 ? (
          <EmptyState
            title="Produk tidak ditemukan"
            description={debouncedSearch || params.categoryId || params.isActive !== undefined ? "Coba ubah filter pencarian." : "Tambahkan produk pertama toko."}
          />
        ) : (
          <>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="pl-5">Produk</TableHead>
                  <TableHead>Kategori</TableHead>
                  <TableHead className="text-right">Harga</TableHead>
                  <TableHead className="text-right">Total stok</TableHead>
                  <TableHead className="pr-5">Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody className={query.isPlaceholderData ? "opacity-60" : undefined}>
                {query.isPending &&
                  [0, 1, 2, 3].map((key) => (
                    <TableRow key={key}>
                      <TableCell colSpan={5} className="px-5">
                        <div className="h-10 animate-pulse rounded bg-muted" />
                      </TableCell>
                    </TableRow>
                  ))}
                {query.data?.data.map((product) => (
                  <TableRow
                    key={product.id}
                    className="cursor-pointer"
                    onClick={() => router.push(`/admin/products/${product.id}`)}
                  >
                    <TableCell className="pl-5">
                      <div className="flex items-center gap-3">
                        <ProductImageBox src={product.imageUrl} alt={product.name} sizes="48px" className="size-12 shrink-0 rounded-md" />
                        <div className="min-w-0">
                          <Link
                            href={`/admin/products/${product.id}`}
                            className="block max-w-64 truncate font-medium hover:underline"
                            onClick={(event) => event.stopPropagation()}
                          >
                            {product.name}
                          </Link>
                          <p className="text-xs text-muted-foreground">{product.variantCount} varian</p>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>{product.category.name}</TableCell>
                    <TableCell className="text-right tabular-nums">{formatRupiah(product.price)}</TableCell>
                    <TableCell className="text-right tabular-nums">
                      <span className={product.totalStock === 0 ? "font-medium text-destructive" : undefined}>
                        {product.totalStock.toLocaleString("id-ID")}
                      </span>
                    </TableCell>
                    <TableCell className="pr-5">
                      <div className="flex flex-wrap gap-1">
                        {product.isActive ? <Pill tone="success">Aktif</Pill> : <Pill>Nonaktif</Pill>}
                        {product.isFeatured && <Pill tone="dark">Unggulan</Pill>}
                      </div>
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
