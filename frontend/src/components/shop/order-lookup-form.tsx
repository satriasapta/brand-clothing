"use client";

import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation } from "@tanstack/react-query";
import { Loader2 } from "lucide-react";
import { useForm } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { api, getErrorMessage, toQueryString } from "@/lib/api-client";
import { normalizePhone, orderLookupSchema, type OrderLookupValues } from "@/lib/validators";
import type { OrderLookupResult } from "@/types/api";

export function OrderLookupForm() {
  const router = useRouter();
  const form = useForm<OrderLookupValues>({
    resolver: zodResolver(orderLookupSchema),
    defaultValues: { orderNumber: "", phone: "" },
  });
  const errors = form.formState.errors;

  const mutation = useMutation({
    mutationFn: (values: OrderLookupValues) =>
      api.post<OrderLookupResult>("/orders/lookup", {
        orderNumber: values.orderNumber.trim().toUpperCase(),
        phone: normalizePhone(values.phone),
      }),
    onSuccess: (result) => {
      router.push(`/orders/${encodeURIComponent(result.orderNumber)}${toQueryString({ token: result.accessToken })}`);
    },
  });

  return (
    <form noValidate onSubmit={form.handleSubmit((values) => mutation.mutate(values))} className="space-y-5">
      <Field data-invalid={!!errors.orderNumber}>
        <FieldLabel htmlFor="orderNumber">Nomor pesanan</FieldLabel>
        <Input
          id="orderNumber"
          placeholder="INV-20261105-7K2QX"
          autoCapitalize="characters"
          className="h-12 px-3.5 text-base uppercase placeholder:normal-case md:text-base"
          aria-invalid={!!errors.orderNumber}
          {...form.register("orderNumber")}
        />
        <FieldError errors={[errors.orderNumber]} />
      </Field>
      <Field data-invalid={!!errors.phone}>
        <FieldLabel htmlFor="phone">Nomor HP saat checkout</FieldLabel>
        <Input
          id="phone"
          type="tel"
          inputMode="tel"
          placeholder="08xxxxxxxxxx"
          className="h-12 px-3.5 text-base md:text-base"
          aria-invalid={!!errors.phone}
          {...form.register("phone")}
        />
        <FieldError errors={[errors.phone]} />
      </Field>

      {mutation.isError && (
        <p className="text-sm font-medium text-destructive" role="alert">
          {getErrorMessage(mutation.error)}
        </p>
      )}

      <Button type="submit" size="xl" className="w-full" disabled={mutation.isPending || mutation.isSuccess}>
        {(mutation.isPending || mutation.isSuccess) && <Loader2 className="size-5 animate-spin" />}
        Cek pesanan
      </Button>
    </form>
  );
}
