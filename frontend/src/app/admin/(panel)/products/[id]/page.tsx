"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ExternalLink, Trash2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { ErrorState, PageHeader, Pill, SectionCard } from "@/components/admin/admin-ui";
import { ImageManager } from "@/components/admin/image-manager";
import { ProductForm } from "@/components/admin/product-form";
import { VariantTable } from "@/components/admin/variant-table";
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
import { Skeleton } from "@/components/ui/skeleton";
import { ApiError, api, getErrorMessage } from "@/lib/api-client";
import type { AdminProductDetail } from "@/types/api";

export default function EditProductPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const queryClient = useQueryClient();
  const [confirmDelete, setConfirmDelete] = useState(false);

  const query = useQuery({
    queryKey: ["admin-product", id],
    queryFn: ({ signal }) => api.get<AdminProductDetail>(`/admin/products/${id}`, { signal }),
  });
  const product = query.data;

  const deactivate = useMutation({
    mutationFn: () => api.patch<AdminProductDetail>(`/admin/products/${id}`, { isActive: false }),
    onSuccess: (saved) => {
      queryClient.setQueryData(["admin-product", id], saved);
      void queryClient.invalidateQueries({ queryKey: ["admin-products"] });
      toast.success("Produk dinonaktifkan");
    },
    onError: (error) => toast.error(getErrorMessage(error)),
  });

  const remove = useMutation({
    mutationFn: () => api.delete(`/admin/products/${id}`),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["admin-products"] });
      toast.success("Produk dihapus");
      router.replace("/admin/products");
    },
    onError: (error) => {
      if (error instanceof ApiError && error.code === "CONFLICT") {
        toast.error("Produk sudah pernah dipesan", {
          description: "Produk tidak bisa dihapus. Nonaktifkan agar tidak tampil di toko.",
          action: product?.isActive ? { label: "Nonaktifkan", onClick: () => deactivate.mutate() } : undefined,
        });
        return;
      }
      toast.error(getErrorMessage(error));
    },
    onSettled: () => setConfirmDelete(false),
  });

  if (query.isError) {
    return (
      <>
        <PageHeader title="Produk" backHref="/admin/products" backLabel="Daftar produk" />
        <ErrorState error={query.error} onRetry={() => void query.refetch()} />
      </>
    );
  }

  if (!product) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-8 w-64" />
        <Skeleton className="h-96 w-full rounded-xl" />
      </div>
    );
  }

  return (
    <>
      <PageHeader
        backHref="/admin/products"
        backLabel="Daftar produk"
        title={product.name}
        description={
          <span className="flex flex-wrap items-center gap-2">
            {product.isActive ? <Pill tone="success">Aktif</Pill> : <Pill>Nonaktif</Pill>}
            {product.isFeatured && <Pill tone="dark">Unggulan</Pill>}
            <span>{product.category.name}</span>
          </span>
        }
        actions={
          product.isActive && (
            <Button asChild variant="outline" size="sm">
              <Link href={`/products/${product.slug}`} target="_blank">
                Lihat di toko <ExternalLink />
              </Link>
            </Button>
          )
        }
      />

      <div className="space-y-6">
        <ProductForm key={product.updatedAt} product={product} />
        <ImageManager productId={product.id} images={product.images} />
        <VariantTable productId={product.id} variants={product.variants} />

        <SectionCard title="Hapus Produk" description="Produk yang sudah pernah dipesan tidak dapat dihapus — nonaktifkan saja.">
          <Button variant="destructive" className="w-fit" onClick={() => setConfirmDelete(true)}>
            <Trash2 /> Hapus Produk
          </Button>
        </SectionCard>
      </div>

      <AlertDialog open={confirmDelete} onOpenChange={setConfirmDelete}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Hapus “{product.name}”?</AlertDialogTitle>
            <AlertDialogDescription>
              Semua varian dan gambar produk ini ikut terhapus permanen.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Batal</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-white hover:bg-destructive/90"
              disabled={remove.isPending}
              onClick={(event) => {
                event.preventDefault();
                remove.mutate();
              }}
            >
              Hapus
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
