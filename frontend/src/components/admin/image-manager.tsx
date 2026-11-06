"use client";

import Image from "next/image";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, ArrowRight, ImagePlus, Loader2, Trash2 } from "lucide-react";
import { useRef, useState } from "react";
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
import { api, getErrorMessage } from "@/lib/api-client";
import type { AdminProductImage } from "@/types/api";
import { SectionCard } from "./admin-ui";

const ALLOWED_TYPES = ["image/jpeg", "image/png", "image/webp"];
const MAX_FILE_MB = 2;
const MAX_FILES_PER_UPLOAD = 8;

export function ImageManager({ productId, images }: { productId: string; images: AdminProductImage[] }) {
  const queryClient = useQueryClient();
  const inputRef = useRef<HTMLInputElement>(null);
  const [deleting, setDeleting] = useState<AdminProductImage | null>(null);

  const refresh = () => {
    void queryClient.invalidateQueries({ queryKey: ["admin-product", productId] });
    void queryClient.invalidateQueries({ queryKey: ["admin-products"] });
  };

  const upload = useMutation({
    mutationFn: (files: File[]) => {
      const formData = new FormData();
      files.forEach((file) => formData.append("images", file));
      return api.upload<AdminProductImage[]>(`/admin/products/${productId}/images`, formData);
    },
    onSuccess: (_, files) => {
      toast.success(`${files.length} gambar diunggah`);
      refresh();
    },
    onError: (error) => toast.error(getErrorMessage(error)),
  });

  const reorder = useMutation({
    mutationFn: (imageIds: string[]) => api.patch(`/admin/products/${productId}/images/order`, { imageIds }),
    onSuccess: refresh,
    onError: (error) => toast.error(getErrorMessage(error)),
  });

  const remove = useMutation({
    mutationFn: (image: AdminProductImage) => api.delete(`/admin/images/${image.id}`),
    onSuccess: () => {
      toast.success("Gambar dihapus");
      refresh();
    },
    onError: (error) => toast.error(getErrorMessage(error)),
    onSettled: () => setDeleting(null),
  });

  function handleFiles(fileList: FileList | null) {
    const files = Array.from(fileList ?? []);
    if (inputRef.current) inputRef.current.value = "";
    if (files.length === 0) return;

    if (files.length > MAX_FILES_PER_UPLOAD) {
      toast.error(`Maksimal ${MAX_FILES_PER_UPLOAD} gambar sekali upload.`);
      return;
    }
    const invalidType = files.find((file) => !ALLOWED_TYPES.includes(file.type));
    if (invalidType) {
      toast.error(`${invalidType.name}: format harus JPG, PNG, atau WEBP.`);
      return;
    }
    const tooLarge = files.find((file) => file.size > MAX_FILE_MB * 1024 * 1024);
    if (tooLarge) {
      toast.error(`${tooLarge.name}: ukuran maksimal ${MAX_FILE_MB} MB.`);
      return;
    }
    upload.mutate(files);
  }

  function move(index: number, delta: number) {
    const ids = images.map((image) => image.id);
    const target = index + delta;
    if (target < 0 || target >= ids.length) return;
    [ids[index], ids[target]] = [ids[target], ids[index]];
    reorder.mutate(ids);
  }

  const busy = upload.isPending || reorder.isPending || remove.isPending;

  return (
    <SectionCard
      title="Gambar Produk"
      description={`JPG, PNG, atau WEBP · maks. ${MAX_FILE_MB} MB per file · gambar pertama menjadi gambar utama.`}
      actions={
        <>
          <input
            ref={inputRef}
            type="file"
            accept={ALLOWED_TYPES.join(",")}
            multiple
            className="hidden"
            onChange={(event) => handleFiles(event.target.files)}
          />
          <Button size="sm" onClick={() => inputRef.current?.click()} disabled={busy}>
            {upload.isPending ? <Loader2 className="animate-spin" /> : <ImagePlus />}
            Upload
          </Button>
        </>
      }
    >
      {images.length === 0 ? (
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          className="flex w-full flex-col items-center justify-center gap-2 rounded-lg border border-dashed py-12 text-sm text-muted-foreground hover:bg-muted/40"
        >
          <ImagePlus className="size-6" />
          Belum ada gambar. Klik untuk upload.
        </button>
      ) : (
        <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
          {images.map((image, index) => (
            <li key={image.id} className="group">
              <div className="relative aspect-[4/5] overflow-hidden rounded-lg bg-surface">
                <Image src={image.url} alt={image.alt ?? ""} fill unoptimized sizes="240px" className="object-cover" />
                {index === 0 && (
                  <span className="absolute top-2 left-2 rounded-full bg-foreground px-2 py-0.5 text-xs font-medium text-background">
                    Utama
                  </span>
                )}
              </div>
              <div className="mt-2 flex items-center justify-between">
                <span className="text-xs text-muted-foreground">#{index + 1}</span>
                <div className="flex gap-1">
                  <Button variant="ghost" size="icon-sm" onClick={() => move(index, -1)} disabled={busy || index === 0} aria-label="Pindah ke urutan sebelumnya">
                    <ArrowLeft />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    onClick={() => move(index, 1)}
                    disabled={busy || index === images.length - 1}
                    aria-label="Pindah ke urutan berikutnya"
                  >
                    <ArrowRight />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    onClick={() => setDeleting(image)}
                    disabled={busy}
                    aria-label="Hapus gambar"
                    className="text-destructive hover:text-destructive"
                  >
                    <Trash2 />
                  </Button>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}

      <AlertDialog open={deleting !== null} onOpenChange={(open) => !open && setDeleting(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Hapus gambar ini?</AlertDialogTitle>
            <AlertDialogDescription>File gambar akan dihapus permanen dari server.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Batal</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-white hover:bg-destructive/90"
              disabled={remove.isPending}
              onClick={(event) => {
                event.preventDefault();
                if (deleting) remove.mutate(deleting);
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
