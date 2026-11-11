"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Loader2 } from "lucide-react";
import { useState } from "react";
import { FormProvider, useForm } from "react-hook-form";
import { toast } from "sonner";
import { AddressFields, AddressSummary, inputClass } from "@/components/shop/address-fields";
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
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { accountKeys, useCustomer } from "@/lib/account";
import { api, getErrorMessage } from "@/lib/api-client";
import {
  emptyAddressFields,
  savedAddressSchema,
  toAddressPayload,
  type SavedAddressValues,
} from "@/lib/validators";
import type { SavedAddress, SavedAddressPayload } from "@/types/api";

const MAX_ADDRESSES = 10;

function toFormValues(address: SavedAddress): SavedAddressValues {
  return {
    ...emptyAddressFields,
    name: address.recipientName,
    phone: address.phone,
    address: address.address,
    // Alamat yang dulu diisi manual tidak punya id kecamatan → pembeli memilih ulang kecamatannya.
    areaId: address.areaId ?? "",
    areaLabel: address.areaId ? address.areaLabel : "",
    areaCity: address.city ?? "",
    areaPostalCode: address.postalCode ?? "",
    label: address.label ?? "",
    isDefault: address.isDefault,
  };
}

function AddressForm({
  address,
  defaults,
  onDone,
}: {
  address: SavedAddress | null;
  defaults: { name: string; phone: string };
  onDone: () => void;
}) {
  const queryClient = useQueryClient();
  const form = useForm<SavedAddressValues>({
    resolver: zodResolver(savedAddressSchema),
    defaultValues: address
      ? toFormValues(address)
      : { ...emptyAddressFields, ...defaults, label: "", isDefault: false },
    mode: "onTouched",
  });
  const errors = form.formState.errors;

  const mutation = useMutation({
    mutationFn: (values: SavedAddressValues) => {
      const body: SavedAddressPayload = {
        ...toAddressPayload(values),
        label: values.label || null,
        isDefault: values.isDefault,
      };
      return address
        ? api.patch<SavedAddress>(`/account/addresses/${address.id}`, body)
        : api.post<SavedAddress>("/account/addresses", body);
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: accountKeys.addresses });
      toast.success(address ? "Alamat diperbarui" : "Alamat disimpan");
      onDone();
    },
  });

  return (
    <FormProvider {...form}>
      <form noValidate onSubmit={form.handleSubmit((values) => mutation.mutate(values))} className="space-y-5">
        <Field data-invalid={!!errors.label}>
          <FieldLabel htmlFor="address-label">
            Label <span className="font-normal text-muted-foreground">(opsional)</span>
          </FieldLabel>
          <Input
            id="address-label"
            placeholder="Rumah, Kantor, Kos"
            maxLength={30}
            className={inputClass}
            aria-invalid={!!errors.label}
            {...form.register("label")}
          />
          <FieldError errors={[errors.label]} />
        </Field>

        <AddressFields />

        {!address?.isDefault && (
          <label className="flex cursor-pointer items-center gap-3 text-[15px]">
            <input type="checkbox" className="size-4 accent-foreground" {...form.register("isDefault")} />
            Jadikan alamat utama
          </label>
        )}

        {mutation.isError && (
          <p className="border-l-2 border-destructive pl-3 text-sm text-destructive" role="alert">
            {getErrorMessage(mutation.error)}
          </p>
        )}

        <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end">
          <Button type="button" variant="outline" size="lg" onClick={onDone}>
            Batal
          </Button>
          <Button type="submit" size="lg" disabled={mutation.isPending}>
            {mutation.isPending && <Loader2 className="animate-spin" />}
            Simpan alamat
          </Button>
        </div>
      </form>
    </FormProvider>
  );
}

export function AddressBook() {
  const queryClient = useQueryClient();
  const { customer } = useCustomer();
  /** null = tertutup, "new" = tambah, selain itu alamat yang diubah. */
  const [editing, setEditing] = useState<SavedAddress | "new" | null>(null);
  const [deleting, setDeleting] = useState<SavedAddress | null>(null);

  const query = useQuery({
    queryKey: accountKeys.addresses,
    queryFn: ({ signal }) => api.get<SavedAddress[]>("/account/addresses", { signal }),
  });

  const refresh = () => queryClient.invalidateQueries({ queryKey: accountKeys.addresses });

  const makeDefault = useMutation({
    mutationFn: (address: SavedAddress) => {
      const { id, ...rest } = address;
      return api.patch<SavedAddress>(`/account/addresses/${id}`, { ...rest, isDefault: true });
    },
    onSuccess: refresh,
    onError: (error) => toast.error(getErrorMessage(error)),
  });

  const remove = useMutation({
    mutationFn: (address: SavedAddress) => api.delete<null>(`/account/addresses/${address.id}`),
    onSuccess: async () => {
      await refresh();
      setDeleting(null);
      toast.success("Alamat dihapus");
    },
    onError: (error) => toast.error(getErrorMessage(error)),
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
        {getErrorMessage(query.error, "Alamat tidak dapat dimuat.")}
      </p>
    );
  }

  const addresses = query.data;
  const canAdd = addresses.length < MAX_ADDRESSES;

  return (
    <div>
      {addresses.length === 0 ? (
        <div className="border-t py-8">
          <p className="font-medium">Belum ada alamat tersimpan.</p>
          <p className="mt-1 max-w-md text-[15px] text-muted-foreground">
            Simpan alamat sekali, lalu saat checkout tinggal pilih — tidak perlu mengetik nama, nomor HP, dan alamat
            lagi.
          </p>
        </div>
      ) : (
        <ul className="border-t">
          {addresses.map((address) => (
            <li key={address.id} className="flex flex-col gap-4 border-b py-5 sm:flex-row sm:justify-between">
              <div className="min-w-0">
                {(address.label || address.isDefault) && (
                  <p className="label-caps mb-1.5">
                    {[address.label, address.isDefault ? "Alamat utama" : null].filter(Boolean).join(" · ")}
                  </p>
                )}
                <AddressSummary address={address} />
              </div>
              <div className="flex shrink-0 items-start gap-5 text-sm">
                {!address.isDefault && (
                  <button
                    type="button"
                    className="link-underline disabled:opacity-50"
                    disabled={makeDefault.isPending}
                    onClick={() => makeDefault.mutate(address)}
                  >
                    Jadikan utama
                  </button>
                )}
                <button type="button" className="link-underline" onClick={() => setEditing(address)}>
                  Ubah
                </button>
                <button type="button" className="link-underline text-destructive" onClick={() => setDeleting(address)}>
                  Hapus
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}

      <div className="mt-6">
        <Button size="lg" onClick={() => setEditing("new")} disabled={!canAdd}>
          Tambah alamat
        </Button>
        {!canAdd && (
          <p className="mt-2 text-sm text-muted-foreground">
            Maksimal {MAX_ADDRESSES} alamat. Hapus alamat lama untuk menambah yang baru.
          </p>
        )}
      </div>

      <Dialog open={editing !== null} onOpenChange={(open) => !open && setEditing(null)}>
        <DialogContent className="max-h-[calc(100dvh-2rem)] overflow-y-auto sm:max-w-xl">
          <DialogHeader>
            <DialogTitle className="text-lg font-semibold tracking-tight">
              {editing === "new" ? "Tambah alamat" : "Ubah alamat"}
            </DialogTitle>
            <DialogDescription className="sr-only">Isi data penerima dan alamat pengiriman.</DialogDescription>
          </DialogHeader>
          {editing !== null && (
            <AddressForm
              key={editing === "new" ? "new" : editing.id}
              address={editing === "new" ? null : editing}
              defaults={{ name: customer?.name ?? "", phone: customer?.phone ?? "" }}
              onDone={() => setEditing(null)}
            />
          )}
        </DialogContent>
      </Dialog>

      <AlertDialog open={deleting !== null} onOpenChange={(open) => !open && setDeleting(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Hapus alamat ini?</AlertDialogTitle>
            <AlertDialogDescription>
              {deleting ? `${deleting.recipientName} — ${deleting.address}, ${deleting.areaLabel}` : ""}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Batal</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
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
    </div>
  );
}
