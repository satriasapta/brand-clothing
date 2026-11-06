"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation } from "@tanstack/react-query";
import { Loader2 } from "lucide-react";
import { Controller, useForm } from "react-hook-form";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { api, getErrorMessage } from "@/lib/api-client";
import { trackingSchema, type TrackingValues } from "@/lib/validators";
import type { AdminOrderDetail } from "@/types/api";

const COURIERS = [
  { code: "jne", name: "JNE" },
  { code: "jnt", name: "J&T Express" },
  { code: "sicepat", name: "SiCepat" },
] as const;

type CourierCode = TrackingValues["courierCode"];

function isCourierCode(value: string | null): value is CourierCode {
  return COURIERS.some((courier) => courier.code === value);
}

/** Form input resi manual. PAID/PROCESSING → SHIPPED; SHIPPED → koreksi resi. */
export function TrackingNumberForm({
  order,
  onSaved,
}: {
  order: AdminOrderDetail;
  onSaved: (order: AdminOrderDetail) => void;
}) {
  const isCorrection = order.status === "SHIPPED";
  // Default = kurir pesanan; pesanan tarif flat (fallback) wajib memilih kurir aktual.
  const defaultCourier = isCourierCode(order.trackingCourierCode)
    ? order.trackingCourierCode
    : !order.isFallbackShipping && isCourierCode(order.courierCode)
      ? order.courierCode
      : undefined;

  const form = useForm<TrackingValues>({
    resolver: zodResolver(trackingSchema),
    defaultValues: {
      courierCode: defaultCourier as CourierCode,
      trackingNumber: order.trackingNumber ?? "",
    },
  });
  const errors = form.formState.errors;

  const mutation = useMutation({
    mutationFn: (values: TrackingValues) =>
      api.patch<AdminOrderDetail>(`/admin/orders/${order.id}/tracking`, {
        courierCode: values.courierCode,
        trackingNumber: values.trackingNumber.trim().toUpperCase(),
      }),
    onSuccess: (saved) => {
      toast.success(isCorrection ? "Nomor resi diperbarui" : "Resi disimpan — status pesanan: Dikirim");
      onSaved(saved);
    },
    onError: (error) => toast.error(getErrorMessage(error)),
  });

  return (
    <form noValidate onSubmit={form.handleSubmit((values) => mutation.mutate(values))} className="space-y-4">
      <Field data-invalid={!!errors.courierCode}>
        <FieldLabel htmlFor="courierCode">Kurir</FieldLabel>
        <Controller
          control={form.control}
          name="courierCode"
          render={({ field }) => (
            <Select value={field.value ?? ""} onValueChange={field.onChange}>
              <SelectTrigger id="courierCode" className="w-full" aria-invalid={!!errors.courierCode}>
                <SelectValue placeholder="Pilih kurir aktual" />
              </SelectTrigger>
              <SelectContent>
                {COURIERS.map((courier) => (
                  <SelectItem key={courier.code} value={courier.code}>
                    {courier.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
        />
        {order.isFallbackShipping && <FieldDescription>Pesanan memakai tarif flat — pilih kurir yang dipakai.</FieldDescription>}
        <FieldError errors={[errors.courierCode]} />
      </Field>
      <Field data-invalid={!!errors.trackingNumber}>
        <FieldLabel htmlFor="trackingNumber">Nomor resi</FieldLabel>
        <Input
          id="trackingNumber"
          className="font-mono uppercase"
          autoComplete="off"
          aria-invalid={!!errors.trackingNumber}
          {...form.register("trackingNumber")}
        />
        <FieldError errors={[errors.trackingNumber]} />
      </Field>
      <Button type="submit" className="w-full" disabled={mutation.isPending}>
        {mutation.isPending && <Loader2 className="animate-spin" />}
        {isCorrection ? "Simpan Koreksi Resi" : "Simpan Resi & Tandai Dikirim"}
      </Button>
    </form>
  );
}
