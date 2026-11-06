"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { EmptyState, ErrorState, PageHeader, SectionCard } from "@/components/admin/admin-ui";
import { CategoryDialog } from "@/components/admin/category-dialog";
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
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { api, getErrorMessage } from "@/lib/api-client";
import type { AdminCategory } from "@/types/api";

export default function AdminCategoriesPage() {
  const queryClient = useQueryClient();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<AdminCategory | null>(null);
  const [deleting, setDeleting] = useState<AdminCategory | null>(null);

  const query = useQuery({
    queryKey: ["admin-categories"],
    queryFn: ({ signal }) => api.get<AdminCategory[]>("/admin/categories", { signal }),
  });

  const deleteMutation = useMutation({
    mutationFn: (category: AdminCategory) => api.delete(`/admin/categories/${category.id}`),
    onSuccess: () => {
      toast.success("Kategori dihapus");
      void queryClient.invalidateQueries({ queryKey: ["admin-categories"] });
    },
    onError: (error) => toast.error(getErrorMessage(error)),
    onSettled: () => setDeleting(null),
  });

  function openCreate() {
    setEditing(null);
    setDialogOpen(true);
  }

  function openEdit(category: AdminCategory) {
    setEditing(category);
    setDialogOpen(true);
  }

  return (
    <>
      <PageHeader
        title="Kategori"
        description="Kelompokkan produk agar mudah dicari pembeli."
        actions={
          <Button onClick={openCreate}>
            <Plus /> Tambah Kategori
          </Button>
        }
      />

      <SectionCard contentClassName="p-0">
        {query.isError ? (
          <div className="p-5">
            <ErrorState error={query.error} onRetry={() => void query.refetch()} />
          </div>
        ) : query.data && query.data.length === 0 ? (
          <EmptyState
            title="Belum ada kategori"
            description="Buat kategori pertama, misalnya Kaos atau Kemeja."
            action={
              <Button onClick={openCreate}>
                <Plus /> Tambah Kategori
              </Button>
            }
          />
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="pl-5">Nama</TableHead>
                <TableHead>Slug</TableHead>
                <TableHead className="text-right">Urutan</TableHead>
                <TableHead className="text-right">Produk</TableHead>
                <TableHead className="pr-5 text-right">Aksi</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {query.isPending &&
                [0, 1, 2].map((key) => (
                  <TableRow key={key}>
                    <TableCell colSpan={5} className="px-5">
                      <div className="h-5 animate-pulse rounded bg-muted" />
                    </TableCell>
                  </TableRow>
                ))}
              {query.data?.map((category) => (
                <TableRow key={category.id}>
                  <TableCell className="pl-5 font-medium">{category.name}</TableCell>
                  <TableCell className="text-muted-foreground">{category.slug}</TableCell>
                  <TableCell className="text-right tabular-nums">{category.sortOrder}</TableCell>
                  <TableCell className="text-right tabular-nums">{category.productCount}</TableCell>
                  <TableCell className="pr-5">
                    <div className="flex justify-end gap-1">
                      <Button variant="ghost" size="icon-sm" onClick={() => openEdit(category)} aria-label={`Ubah ${category.name}`}>
                        <Pencil />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        onClick={() => setDeleting(category)}
                        aria-label={`Hapus ${category.name}`}
                        className="text-destructive hover:text-destructive"
                      >
                        <Trash2 />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </SectionCard>

      <CategoryDialog open={dialogOpen} onOpenChange={setDialogOpen} category={editing} />

      <AlertDialog open={deleting !== null} onOpenChange={(open) => !open && setDeleting(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Hapus kategori “{deleting?.name}”?</AlertDialogTitle>
            <AlertDialogDescription>
              {deleting && deleting.productCount > 0
                ? `Kategori ini masih memiliki ${deleting.productCount} produk sehingga tidak dapat dihapus. Pindahkan produknya terlebih dahulu.`
                : "Tindakan ini tidak dapat dibatalkan."}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Batal</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              disabled={deleteMutation.isPending || (deleting?.productCount ?? 0) > 0}
              onClick={(event) => {
                event.preventDefault();
                if (deleting) deleteMutation.mutate(deleting);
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
