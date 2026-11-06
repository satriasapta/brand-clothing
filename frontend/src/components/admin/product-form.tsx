"use client";

import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Loader2, Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import { Controller, useFieldArray, useForm, useWatch, type FieldPath, type Resolver } from "react-hook-form";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { ApiError, api, getErrorMessage } from "@/lib/api-client";
import { slugify } from "@/lib/format";
import {
  emptyVariant,
  productCreateSchema,
  productSchema,
  toNullableInt,
  type ProductCreateValues,
} from "@/lib/validators";
import type { AdminCategory, AdminProductDetail } from "@/types/api";
import { SectionCard } from "./admin-ui";

export const VARIANT_GRID =
  "grid grid-cols-2 gap-2 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_minmax(0,1.2fr)_minmax(0,0.8fr)_minmax(0,1.1fr)_auto_auto] md:items-start";

export function VariantGridHeader() {
  return (
    <div className={`${VARIANT_GRID} hidden px-1 pb-2 text-xs font-medium text-muted-foreground md:grid`}>
      <span>Ukuran</span>
      <span>Warna</span>
      <span>SKU (opsional)</span>
      <span>Stok</span>
      <span>Harga khusus</span>
      <span>Aktif</span>
      <span className="w-[72px]" />
    </div>
  );
}

function toFormValues(product?: AdminProductDetail): ProductCreateValues {
  return {
    name: product?.name ?? "",
    slug: product?.slug ?? "",
    categoryId: product?.categoryId ?? "",
    description: product?.description ?? "",
    price: product ? String(product.price) : "",
    weightGram: product ? String(product.weightGram) : "",
    isFeatured: product?.isFeatured ?? false,
    isActive: product?.isActive ?? true,
    variants: product ? [] : [{ ...emptyVariant }],
  };
}

/** Form produk. Mode `create` sekaligus membuat varian awal; mode `edit` hanya data produk. */
export function ProductForm({ product }: { product?: AdminProductDetail }) {
  const mode = product ? "edit" : "create";
  const router = useRouter();
  const queryClient = useQueryClient();
  const [slugTouched, setSlugTouched] = useState(mode === "edit");

  const categoriesQuery = useQuery({
    queryKey: ["admin-categories"],
    queryFn: ({ signal }) => api.get<AdminCategory[]>("/admin/categories", { signal }),
  });

  const form = useForm<ProductCreateValues>({
    resolver: zodResolver(mode === "create" ? productCreateSchema : productSchema) as unknown as Resolver<ProductCreateValues>,
    defaultValues: toFormValues(product),
  });
  const { register, control, formState, setValue, setError } = form;
  const errors = formState.errors;
  const variants = useFieldArray({ control, name: "variants" });
  const slugValue = useWatch({ control, name: "slug" });

  const mutation = useMutation({
    mutationFn: async (values: ProductCreateValues) => {
      const body = {
        name: values.name,
        slug: values.slug || undefined,
        categoryId: values.categoryId,
        description: values.description,
        price: Number(values.price),
        weightGram: Number(values.weightGram),
        isFeatured: values.isFeatured,
        isActive: values.isActive,
      };
      if (product) {
        return api.patch<AdminProductDetail>(`/admin/products/${product.id}`, body);
      }
      return api.post<AdminProductDetail>("/admin/products", {
        ...body,
        variants: values.variants.map((variant) => ({
          size: variant.size,
          color: variant.color,
          sku: variant.sku || null,
          stock: Number(variant.stock),
          priceOverride: toNullableInt(variant.priceOverride),
          isActive: variant.isActive,
        })),
      });
    },
    onSuccess: (saved) => {
      void queryClient.invalidateQueries({ queryKey: ["admin-products"] });
      if (product) {
        queryClient.setQueryData(["admin-product", saved.id], saved);
        toast.success("Produk disimpan");
        form.reset(toFormValues(saved));
      } else {
        toast.success("Produk dibuat", { description: "Sekarang upload gambar produk." });
        router.push(`/admin/products/${saved.id}`);
      }
    },
    onError: (error) => {
      if (error instanceof ApiError && Array.isArray(error.details)) {
        for (const detail of error.details) {
          if (detail.path) setError(detail.path as FieldPath<ProductCreateValues>, { message: detail.message });
        }
      }
      toast.error(getErrorMessage(error));
    },
  });

  const nameField = register("name", {
    onChange: (event) => {
      if (!slugTouched) setValue("slug", slugify(event.target.value));
    },
  });
  const slugField = register("slug", { onChange: () => setSlugTouched(true) });

  return (
    <form noValidate onSubmit={form.handleSubmit((values) => mutation.mutate(values))} className="space-y-6">
      <SectionCard title="Informasi Produk">
        <div className="grid gap-5 md:grid-cols-2">
          <Field data-invalid={!!errors.name} className="md:col-span-2">
            <FieldLabel htmlFor="name">Nama produk</FieldLabel>
            <Input id="name" aria-invalid={!!errors.name} {...nameField} />
            <FieldError errors={[errors.name]} />
          </Field>
          <Field data-invalid={!!errors.slug}>
            <FieldLabel htmlFor="slug">Slug URL</FieldLabel>
            <Input id="slug" aria-invalid={!!errors.slug} {...slugField} />
            <FieldDescription>/products/{slugValue || "…"}</FieldDescription>
            <FieldError errors={[errors.slug]} />
          </Field>
          <Field data-invalid={!!errors.categoryId}>
            <FieldLabel htmlFor="categoryId">Kategori</FieldLabel>
            <Controller
              control={control}
              name="categoryId"
              render={({ field }) => (
                <Select value={field.value} onValueChange={field.onChange}>
                  <SelectTrigger id="categoryId" className="w-full" aria-invalid={!!errors.categoryId}>
                    <SelectValue placeholder={categoriesQuery.isPending ? "Memuat…" : "Pilih kategori"} />
                  </SelectTrigger>
                  <SelectContent>
                    {categoriesQuery.data?.map((category) => (
                      <SelectItem key={category.id} value={category.id}>
                        {category.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            />
            {categoriesQuery.data?.length === 0 && (
              <FieldDescription>Belum ada kategori. Buat kategori terlebih dahulu.</FieldDescription>
            )}
            <FieldError errors={[errors.categoryId]} />
          </Field>
          <Field data-invalid={!!errors.description} className="md:col-span-2">
            <FieldLabel htmlFor="description">Deskripsi</FieldLabel>
            <Textarea id="description" rows={5} aria-invalid={!!errors.description} {...register("description")} />
            <FieldError errors={[errors.description]} />
          </Field>
          <Field data-invalid={!!errors.price}>
            <FieldLabel htmlFor="price">Harga (Rp)</FieldLabel>
            <Input id="price" inputMode="numeric" placeholder="129000" aria-invalid={!!errors.price} {...register("price")} />
            <FieldDescription>Harga dasar; varian bisa punya harga khusus.</FieldDescription>
            <FieldError errors={[errors.price]} />
          </Field>
          <Field data-invalid={!!errors.weightGram}>
            <FieldLabel htmlFor="weightGram">Berat per pcs (gram)</FieldLabel>
            <Input id="weightGram" inputMode="numeric" placeholder="250" aria-invalid={!!errors.weightGram} {...register("weightGram")} />
            <FieldError errors={[errors.weightGram]} />
          </Field>
          <div className="flex flex-wrap gap-8 md:col-span-2">
            <Controller
              control={control}
              name="isActive"
              render={({ field }) => (
                <label className="flex items-center gap-3 text-sm font-medium">
                  <Switch checked={field.value} onCheckedChange={field.onChange} />
                  Aktif (tampil di toko)
                </label>
              )}
            />
            <Controller
              control={control}
              name="isFeatured"
              render={({ field }) => (
                <label className="flex items-center gap-3 text-sm font-medium">
                  <Switch checked={field.value} onCheckedChange={field.onChange} />
                  Produk unggulan (beranda)
                </label>
              )}
            />
          </div>
        </div>
      </SectionCard>

      {mode === "create" && (
        <SectionCard
          title="Varian"
          description="Minimal 1 varian. Kombinasi ukuran & warna harus unik. Harga khusus kosong = pakai harga dasar."
        >
          <VariantGridHeader />
          <div className="space-y-3">
            {variants.fields.map((item, index) => {
              const rowErrors = errors.variants?.[index];
              return (
                <div key={item.id} className={`${VARIANT_GRID} rounded-lg border p-3 md:border-0 md:p-1`}>
                  <div>
                    <Input placeholder="Ukuran" aria-label="Ukuran" aria-invalid={!!rowErrors?.size} {...register(`variants.${index}.size`)} />
                    <FieldError errors={[rowErrors?.size]} className="mt-1 text-xs" />
                  </div>
                  <div>
                    <Input placeholder="Warna" aria-label="Warna" aria-invalid={!!rowErrors?.color} {...register(`variants.${index}.color`)} />
                    <FieldError errors={[rowErrors?.color]} className="mt-1 text-xs" />
                  </div>
                  <div>
                    <Input placeholder="SKU" aria-label="SKU" aria-invalid={!!rowErrors?.sku} {...register(`variants.${index}.sku`)} />
                    <FieldError errors={[rowErrors?.sku]} className="mt-1 text-xs" />
                  </div>
                  <div>
                    <Input inputMode="numeric" placeholder="Stok" aria-label="Stok" aria-invalid={!!rowErrors?.stock} {...register(`variants.${index}.stock`)} />
                    <FieldError errors={[rowErrors?.stock]} className="mt-1 text-xs" />
                  </div>
                  <div>
                    <Input
                      inputMode="numeric"
                      placeholder="Harga khusus"
                      aria-label="Harga khusus"
                      aria-invalid={!!rowErrors?.priceOverride}
                      {...register(`variants.${index}.priceOverride`)}
                    />
                    <FieldError errors={[rowErrors?.priceOverride]} className="mt-1 text-xs" />
                  </div>
                  <Controller
                    control={control}
                    name={`variants.${index}.isActive`}
                    render={({ field }) => (
                      <label className="flex h-9 items-center gap-2 text-sm">
                        <Switch checked={field.value} onCheckedChange={field.onChange} aria-label="Varian aktif" />
                        <span className="md:sr-only">Aktif</span>
                      </label>
                    )}
                  />
                  <div className="flex justify-end md:w-[72px]">
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      onClick={() => variants.remove(index)}
                      disabled={variants.fields.length <= 1}
                      aria-label="Hapus varian"
                    >
                      <Trash2 />
                    </Button>
                  </div>
                </div>
              );
            })}
          </div>
          {errors.variants?.root?.message || errors.variants?.message ? (
            <p className="mt-2 text-sm text-destructive">{errors.variants?.root?.message ?? errors.variants?.message}</p>
          ) : null}
          <Button type="button" variant="outline" className="mt-4" onClick={() => variants.append({ ...emptyVariant })}>
            <Plus /> Tambah Varian
          </Button>
        </SectionCard>
      )}

      <div className="flex justify-end gap-2">
        {mode === "edit" && (
          <Button type="button" variant="outline" disabled={!formState.isDirty || mutation.isPending} onClick={() => form.reset()}>
            Batalkan Perubahan
          </Button>
        )}
        <Button type="submit" size="lg" disabled={mutation.isPending || (mode === "edit" && !formState.isDirty)}>
          {mutation.isPending && <Loader2 className="animate-spin" />}
          {mode === "create" ? "Simpan Produk" : "Simpan Perubahan"}
        </Button>
      </div>
    </form>
  );
}
