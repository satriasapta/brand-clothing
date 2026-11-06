"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Check, Loader2, Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import { Controller, useForm, type FieldPath } from "react-hook-form";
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
import { FieldError } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { ApiError, api, getErrorMessage } from "@/lib/api-client";
import { emptyVariant, toNullableInt, variantSchema, type VariantValues } from "@/lib/validators";
import type { AdminVariant } from "@/types/api";
import { SectionCard } from "./admin-ui";
import { VARIANT_GRID, VariantGridHeader } from "./product-form";

function toValues(variant?: AdminVariant): VariantValues {
  if (!variant) return { ...emptyVariant };
  return {
    size: variant.size,
    color: variant.color,
    sku: variant.sku ?? "",
    stock: String(variant.stock),
    priceOverride: variant.priceOverride === null ? "" : String(variant.priceOverride),
    isActive: variant.isActive,
  };
}

function toBody(values: VariantValues) {
  return {
    size: values.size,
    color: values.color,
    sku: values.sku || null,
    stock: Number(values.stock),
    priceOverride: toNullableInt(values.priceOverride),
    isActive: values.isActive,
  };
}

/** Satu baris varian: varian yang sudah ada (PATCH) atau baris baru (POST). */
function VariantRow({
  productId,
  variant,
  onSaved,
  onDelete,
}: {
  productId: string;
  variant?: AdminVariant;
  onSaved: () => void;
  onDelete?: (variant: AdminVariant) => void;
}) {
  const form = useForm<VariantValues>({
    resolver: zodResolver(variantSchema),
    defaultValues: toValues(variant),
  });
  const { register, control, formState } = form;
  const errors = formState.errors;

  const mutation = useMutation({
    mutationFn: (values: VariantValues) =>
      variant
        ? api.patch<AdminVariant>(`/admin/variants/${variant.id}`, toBody(values))
        : api.post<AdminVariant>(`/admin/products/${productId}/variants`, toBody(values)),
    onSuccess: (saved) => {
      toast.success(variant ? "Varian disimpan" : "Varian ditambahkan");
      form.reset(variant ? toValues(saved) : toValues());
      onSaved();
    },
    onError: (error) => {
      if (error instanceof ApiError) {
        for (const detail of error.details ?? []) {
          const path = detail.path === "size" ? "color" : detail.path;
          if (path) form.setError(path as FieldPath<VariantValues>, { message: detail.message });
        }
      }
      toast.error(getErrorMessage(error));
    },
  });

  const canSave = variant ? formState.isDirty : true;

  return (
    <form
      noValidate
      onSubmit={form.handleSubmit((values) => mutation.mutate(values))}
      className={`${VARIANT_GRID} rounded-lg border p-3 md:p-2 ${variant ? "" : "border-dashed bg-muted/30"} ${
        variant && !variant.isActive ? "opacity-70" : ""
      }`}
    >
      <div>
        <Input placeholder="Ukuran" aria-label="Ukuran" aria-invalid={!!errors.size} {...register("size")} />
        <FieldError errors={[errors.size]} className="mt-1 text-xs" />
      </div>
      <div>
        <Input placeholder="Warna" aria-label="Warna" aria-invalid={!!errors.color} {...register("color")} />
        <FieldError errors={[errors.color]} className="mt-1 text-xs" />
      </div>
      <div>
        <Input placeholder="SKU" aria-label="SKU" aria-invalid={!!errors.sku} {...register("sku")} />
        <FieldError errors={[errors.sku]} className="mt-1 text-xs" />
      </div>
      <div>
        <Input inputMode="numeric" placeholder="Stok" aria-label="Stok" aria-invalid={!!errors.stock} {...register("stock")} />
        <FieldError errors={[errors.stock]} className="mt-1 text-xs" />
      </div>
      <div>
        <Input
          inputMode="numeric"
          placeholder="Harga dasar"
          aria-label="Harga khusus"
          aria-invalid={!!errors.priceOverride}
          {...register("priceOverride")}
        />
        <FieldError errors={[errors.priceOverride]} className="mt-1 text-xs" />
      </div>
      <Controller
        control={control}
        name="isActive"
        render={({ field }) => (
          <label className="flex h-9 items-center gap-2 text-sm">
            <Switch checked={field.value} onCheckedChange={field.onChange} aria-label="Varian aktif" />
            <span className="md:sr-only">Aktif</span>
          </label>
        )}
      />
      <div className="flex justify-end gap-1 md:w-[72px]">
        <Button
          type="submit"
          size="icon"
          variant={variant ? "outline" : "default"}
          disabled={!canSave || mutation.isPending}
          aria-label={variant ? "Simpan varian" : "Tambah varian"}
        >
          {mutation.isPending ? <Loader2 className="animate-spin" /> : variant ? <Check /> : <Plus />}
        </Button>
        {variant && onDelete && (
          <Button type="button" size="icon" variant="ghost" onClick={() => onDelete(variant)} aria-label="Hapus varian">
            <Trash2 />
          </Button>
        )}
      </div>
    </form>
  );
}

export function VariantTable({ productId, variants }: { productId: string; variants: AdminVariant[] }) {
  const queryClient = useQueryClient();
  const [deleting, setDeleting] = useState<AdminVariant | null>(null);
  const totalStock = variants.reduce((sum, variant) => sum + variant.stock, 0);

  const refresh = () => {
    void queryClient.invalidateQueries({ queryKey: ["admin-product", productId] });
    void queryClient.invalidateQueries({ queryKey: ["admin-products"] });
  };

  const deactivate = useMutation({
    mutationFn: (variant: AdminVariant) => api.patch(`/admin/variants/${variant.id}`, { isActive: false }),
    onSuccess: () => {
      toast.success("Varian dinonaktifkan");
      refresh();
    },
    onError: (error) => toast.error(getErrorMessage(error)),
  });

  const deleteMutation = useMutation({
    mutationFn: (variant: AdminVariant) => api.delete(`/admin/variants/${variant.id}`),
    onSuccess: () => {
      toast.success("Varian dihapus");
      refresh();
    },
    onError: (error, variant) => {
      if (error instanceof ApiError && error.code === "CONFLICT") {
        toast.error("Varian sudah pernah dipesan", {
          description: "Varian tidak bisa dihapus. Nonaktifkan agar tidak tampil di toko.",
          action: variant.isActive ? { label: "Nonaktifkan", onClick: () => deactivate.mutate(variant) } : undefined,
        });
        return;
      }
      toast.error(getErrorMessage(error));
    },
    onSettled: () => setDeleting(null),
  });

  return (
    <SectionCard
      title="Varian"
      description={`${variants.length} varian · total stok ${totalStock.toLocaleString("id-ID")}. Ubah nilai lalu klik ✓ untuk menyimpan per baris.`}
    >
      <VariantGridHeader />
      <div className="space-y-2">
        {variants.map((variant) => (
          <VariantRow
            key={`${variant.id}-${variant.updatedAt}`}
            productId={productId}
            variant={variant}
            onSaved={refresh}
            onDelete={setDeleting}
          />
        ))}
        <VariantRow key={`new-${variants.length}`} productId={productId} onSaved={refresh} />
      </div>

      <AlertDialog open={deleting !== null} onOpenChange={(open) => !open && setDeleting(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              Hapus varian {deleting?.size} / {deleting?.color}?
            </AlertDialogTitle>
            <AlertDialogDescription>
              Varian yang sudah pernah dipesan tidak dapat dihapus — nonaktifkan saja agar tidak tampil di toko.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Batal</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-white hover:bg-destructive/90"
              disabled={deleteMutation.isPending}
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
    </SectionCard>
  );
}
