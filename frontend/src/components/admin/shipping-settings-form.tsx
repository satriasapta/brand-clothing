"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Loader2 } from "lucide-react";
import { useEffect } from "react";
import { useForm, useWatch } from "react-hook-form";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import { api, getErrorMessage } from "@/lib/api-client";
import { formatRupiah } from "@/lib/format";
import { shippingSettingsSchema, type ShippingSettingsValues } from "@/lib/validators";
import type { Courier, ShippingSettings } from "@/types/api";
import { ErrorState, SectionCard } from "./admin-ui";

function CourierSwitches() {
  const queryClient = useQueryClient();
  const query = useQuery({
    queryKey: ["admin-couriers"],
    queryFn: ({ signal }) => api.get<Courier[]>("/admin/couriers", { signal }),
  });

  const mutation = useMutation({
    mutationFn: ({ code, isActive }: { code: string; isActive: boolean }) =>
      api.patch<Courier>(`/admin/couriers/${code}`, { isActive }),
    onSuccess: (courier) => {
      queryClient.setQueryData<Courier[]>(["admin-couriers"], (list) =>
        list?.map((item) => (item.code === courier.code ? courier : item)),
      );
      toast.success(`${courier.name} ${courier.isActive ? "diaktifkan" : "dinonaktifkan"}`);
    },
    onError: (error) => toast.error(getErrorMessage(error)),
  });

  const activeCount = query.data?.filter((courier) => courier.isActive).length ?? 0;

  return (
    <SectionCard
      title="Kurir"
      description="Kurir aktif ditampilkan sebagai pilihan ongkir saat checkout. Minimal 1 kurir harus aktif."
      contentClassName="p-0"
    >
      {query.isError ? (
        <div className="p-5">
          <ErrorState error={query.error} onRetry={() => void query.refetch()} />
        </div>
      ) : query.isPending ? (
        <div className="space-y-3 p-5">
          {[0, 1, 2].map((key) => (
            <Skeleton key={key} className="h-10 w-full" />
          ))}
        </div>
      ) : (
        <ul className="divide-y">
          {query.data.map((courier) => {
            const isLastActive = courier.isActive && activeCount <= 1;
            const pending = mutation.isPending && mutation.variables?.code === courier.code;
            return (
              <li key={courier.code} className="flex items-center justify-between gap-4 px-5 py-4">
                <div>
                  <p className="font-medium">{courier.name}</p>
                  <p className="text-xs text-muted-foreground">
                    {isLastActive ? "Kurir aktif terakhir — tidak dapat dinonaktifkan" : courier.isActive ? "Aktif" : "Nonaktif"}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  {pending && <Loader2 className="size-4 animate-spin text-muted-foreground" />}
                  <Switch
                    checked={courier.isActive}
                    disabled={mutation.isPending || isLastActive}
                    onCheckedChange={(checked) => mutation.mutate({ code: courier.code, isActive: checked })}
                    aria-label={`${courier.isActive ? "Nonaktifkan" : "Aktifkan"} ${courier.name}`}
                  />
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </SectionCard>
  );
}

function FlatRateForm() {
  const queryClient = useQueryClient();
  const query = useQuery({
    queryKey: ["admin-shipping-settings"],
    queryFn: ({ signal }) => api.get<ShippingSettings>("/admin/settings/shipping", { signal }),
  });

  const form = useForm<ShippingSettingsValues>({
    resolver: zodResolver(shippingSettingsSchema),
    defaultValues: { flatShippingCost: "", flatShippingEtd: "" },
  });
  const errors = form.formState.errors;

  useEffect(() => {
    if (query.data) {
      form.reset({
        flatShippingCost: String(query.data.flatShippingCost),
        flatShippingEtd: query.data.flatShippingEtd,
      });
    }
  }, [query.data, form]);

  const mutation = useMutation({
    mutationFn: (values: ShippingSettingsValues) =>
      api.patch<ShippingSettings>("/admin/settings/shipping", {
        flatShippingCost: Number(values.flatShippingCost),
        flatShippingEtd: values.flatShippingEtd,
      }),
    onSuccess: (saved) => {
      queryClient.setQueryData(["admin-shipping-settings"], saved);
      toast.success("Tarif flat disimpan");
    },
    onError: (error) => toast.error(getErrorMessage(error)),
  });

  const costInput = useWatch({ control: form.control, name: "flatShippingCost" });
  const costPreview = Number(costInput);

  return (
    <SectionCard
      title="Tarif Flat Cadangan"
      description="Dipakai otomatis jika cek ongkir Biteship gagal atau tidak ada opsi untuk kurir aktif. Kurir aktual dipilih admin saat input resi."
    >
      {query.isError ? (
        <ErrorState error={query.error} onRetry={() => void query.refetch()} />
      ) : (
        <form noValidate onSubmit={form.handleSubmit((values) => mutation.mutate(values))} className="space-y-5">
          <div className="grid gap-5 sm:grid-cols-2">
            <Field data-invalid={!!errors.flatShippingCost}>
              <FieldLabel htmlFor="flatShippingCost">Tarif (Rp)</FieldLabel>
              <Input
                id="flatShippingCost"
                inputMode="numeric"
                disabled={query.isPending}
                aria-invalid={!!errors.flatShippingCost}
                {...form.register("flatShippingCost")}
              />
              <FieldDescription>
                {Number.isFinite(costPreview) && costInput !== "" ? formatRupiah(costPreview) : "0 – 1.000.000"}
              </FieldDescription>
              <FieldError errors={[errors.flatShippingCost]} />
            </Field>
            <Field data-invalid={!!errors.flatShippingEtd}>
              <FieldLabel htmlFor="flatShippingEtd">Estimasi pengiriman</FieldLabel>
              <Input
                id="flatShippingEtd"
                placeholder="2-5 hari"
                disabled={query.isPending}
                aria-invalid={!!errors.flatShippingEtd}
                {...form.register("flatShippingEtd")}
              />
              <FieldError errors={[errors.flatShippingEtd]} />
            </Field>
          </div>
          <div className="flex justify-end">
            <Button type="submit" disabled={mutation.isPending || query.isPending || !form.formState.isDirty}>
              {mutation.isPending && <Loader2 className="animate-spin" />}
              Simpan
            </Button>
          </div>
        </form>
      )}
    </SectionCard>
  );
}

export function ShippingSettingsForm() {
  return (
    <div className="grid gap-6 lg:grid-cols-2 lg:items-start">
      <CourierSwitches />
      <FlatRateForm />
    </div>
  );
}
