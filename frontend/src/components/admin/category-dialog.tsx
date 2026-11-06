"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Loader2 } from "lucide-react";
import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { ApiError, api, getErrorMessage } from "@/lib/api-client";
import { categorySchema, type CategoryValues } from "@/lib/validators";
import type { AdminCategory } from "@/types/api";

export function CategoryDialog({
  open,
  onOpenChange,
  category,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** null = tambah kategori baru */
  category: AdminCategory | null;
}) {
  const queryClient = useQueryClient();
  const form = useForm<CategoryValues>({
    resolver: zodResolver(categorySchema),
    defaultValues: { name: "", slug: "", sortOrder: "0" },
  });
  const errors = form.formState.errors;

  useEffect(() => {
    if (open) {
      form.reset({
        name: category?.name ?? "",
        slug: category?.slug ?? "",
        sortOrder: String(category?.sortOrder ?? 0),
      });
    }
  }, [open, category, form]);

  const mutation = useMutation({
    mutationFn: (values: CategoryValues) => {
      const body = { name: values.name, slug: values.slug || undefined, sortOrder: Number(values.sortOrder) };
      return category ? api.patch(`/admin/categories/${category.id}`, body) : api.post("/admin/categories", body);
    },
    onSuccess: () => {
      toast.success(category ? "Kategori diperbarui" : "Kategori ditambahkan");
      void queryClient.invalidateQueries({ queryKey: ["admin-categories"] });
      onOpenChange(false);
    },
    onError: (error) => {
      if (error instanceof ApiError && error.code === "CONFLICT") {
        form.setError("slug", { message: error.message });
        return;
      }
      toast.error(getErrorMessage(error));
    },
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{category ? "Ubah Kategori" : "Tambah Kategori"}</DialogTitle>
          <DialogDescription>Kategori dipakai untuk filter di katalog toko.</DialogDescription>
        </DialogHeader>
        <form id="category-form" noValidate onSubmit={form.handleSubmit((values) => mutation.mutate(values))} className="space-y-4">
          <Field data-invalid={!!errors.name}>
            <FieldLabel htmlFor="category-name">Nama</FieldLabel>
            <Input id="category-name" aria-invalid={!!errors.name} {...form.register("name")} />
            <FieldError errors={[errors.name]} />
          </Field>
          <Field data-invalid={!!errors.slug}>
            <FieldLabel htmlFor="category-slug">Slug</FieldLabel>
            <Input id="category-slug" placeholder="otomatis dari nama" aria-invalid={!!errors.slug} {...form.register("slug")} />
            <FieldDescription>Kosongkan untuk dibuat otomatis. Huruf kecil, angka, tanda hubung.</FieldDescription>
            <FieldError errors={[errors.slug]} />
          </Field>
          <Field data-invalid={!!errors.sortOrder}>
            <FieldLabel htmlFor="category-sort">Urutan</FieldLabel>
            <Input id="category-sort" inputMode="numeric" className="w-28" aria-invalid={!!errors.sortOrder} {...form.register("sortOrder")} />
            <FieldDescription>Angka kecil tampil lebih dulu.</FieldDescription>
            <FieldError errors={[errors.sortOrder]} />
          </Field>
        </form>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Batal
          </Button>
          <Button type="submit" form="category-form" disabled={mutation.isPending}>
            {mutation.isPending && <Loader2 className="animate-spin" />}
            Simpan
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
