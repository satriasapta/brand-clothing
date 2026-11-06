"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery } from "@tanstack/react-query";
import { Loader2, Lock } from "lucide-react";
import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import { useForm, useWatch, type FieldPath } from "react-hook-form";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { ApiError, api, getErrorMessage } from "@/lib/api-client";
import {
  checkoutSchema,
  isValidPostalCode,
  normalizePhone,
  type CheckoutValues,
} from "@/lib/validators";
import { toCartPayload, useCartStore } from "@/store/cart-store";
import type { Area, CreateOrderPayload, CreateOrderResult, ShippingQuote } from "@/types/api";
import { AreaAutocomplete } from "./area-autocomplete";
import { useCartValidation } from "./cart-view";
import { OrderSummary } from "./order-summary";
import { ShippingOptions, shippingOptionKey } from "./shipping-options";

const defaultValues: CheckoutValues = {
  name: "",
  phone: "",
  email: "",
  address: "",
  notes: "",
  manualMode: false,
  areaId: "",
  areaLabel: "",
  areaCity: "",
  areaPostalCode: "",
  district: "",
  city: "",
  province: "",
  postalCode: "",
};

/** Path error dari API (customer.phone, shipping.address, …) → nama field form. */
const API_FIELD_MAP: Record<string, FieldPath<CheckoutValues>> = {
  "customer.name": "name",
  "customer.phone": "phone",
  "customer.email": "email",
  "shipping.address": "address",
  "shipping.areaId": "areaId",
  "shipping.postalCode": "postalCode",
  notes: "notes",
};

const inputClass = "h-12 px-4 text-[15px]";

function Section({ title, step, children }: { title: string; step: number; children: ReactNode }) {
  return (
    <section className="border-b pb-10">
      <h2 className="flex items-center gap-3 text-xl font-medium">
        <span className="flex size-7 items-center justify-center rounded-full bg-foreground text-sm text-background">
          {step}
        </span>
        {title}
      </h2>
      <div className="mt-6 space-y-5">{children}</div>
    </section>
  );
}

export function CheckoutForm() {
  const router = useRouter();
  const { hydrated, items, query: cartQuery, isStale } = useCartValidation();
  const clearCart = useCartStore((state) => state.clear);

  const [selectedArea, setSelectedArea] = useState<Area | null>(null);
  const [selectedKey, setSelectedKey] = useState("");
  const [shippingTouched, setShippingTouched] = useState(false);
  const [redirecting, setRedirecting] = useState(false);

  const form = useForm<CheckoutValues>({
    resolver: zodResolver(checkoutSchema),
    defaultValues,
    mode: "onTouched",
  });
  const { register, control, setValue, setError, formState } = form;
  const manualMode = useWatch({ control, name: "manualMode" });
  const manualPostalCode = useWatch({ control, name: "postalCode" });

  // ---------------- Ongkir ----------------
  const payload = useMemo(() => toCartPayload(items), [items]);
  const destination = useMemo(() => {
    if (manualMode) {
      return isValidPostalCode(manualPostalCode)
        ? { destinationAreaId: null, destinationPostalCode: manualPostalCode.trim() }
        : null;
    }
    return selectedArea ? { destinationAreaId: selectedArea.id, destinationPostalCode: null } : null;
  }, [manualMode, manualPostalCode, selectedArea]);

  const ratesQuery = useQuery({
    queryKey: ["shipping-rates", destination, payload],
    queryFn: ({ signal }) =>
      api.post<ShippingQuote>("/shipping/rates", { ...destination, items: payload }, { signal }),
    enabled: hydrated && destination !== null && payload.length > 0,
  });

  // Opsi terpilih: pilihan pembeli jika masih ada, selain itu opsi termurah (urutan dari server).
  const options = ratesQuery.data?.options ?? [];
  const effectiveKey = options.some((option) => shippingOptionKey(option) === selectedKey)
    ? selectedKey
    : options[0]
      ? shippingOptionKey(options[0])
      : "";
  const selectedOption = options.find((option) => shippingOptionKey(option) === effectiveKey);

  // ---------------- Keranjang berubah / tidak valid ----------------
  useEffect(() => {
    if (redirecting || isStale || cartQuery.isFetching || !cartQuery.data) return;
    if (!cartQuery.data.isValid) {
      toast.error("Keranjang perlu diperiksa", {
        id: "cart-invalid",
        description: "Ada produk yang stoknya berubah atau tidak tersedia.",
      });
      router.replace("/cart");
    }
  }, [cartQuery.data, cartQuery.isFetching, isStale, redirecting, router]);

  const handleAreaUnavailable = useCallback(() => {
    setValue("manualMode", true);
    toast.info("Pencarian kecamatan sedang tidak tersedia", {
      id: "area-unavailable",
      description: "Silakan isi kecamatan, kota, provinsi, dan kode pos secara manual.",
    });
  }, [setValue]);

  function handleAreaSelect(area: Area) {
    setSelectedArea(area);
    setValue("areaId", area.id, { shouldValidate: true });
    setValue("areaLabel", area.name);
    setValue("areaCity", area.city ?? "");
    setValue("areaPostalCode", area.postalCode ?? "");
  }

  // ---------------- Submit ----------------
  const mutation = useMutation({
    mutationFn: (body: CreateOrderPayload) => api.post<CreateOrderResult>("/orders", body),
    onSuccess: (result) => {
      setRedirecting(true);
      clearCart();
      window.location.href = result.redirectUrl;
    },
    onError: (error) => {
      if (error instanceof ApiError) {
        switch (error.code) {
          case "OUT_OF_STOCK":
            toast.error("Stok tidak mencukupi", {
              description: "Beberapa produk stoknya berubah. Periksa kembali keranjangmu.",
            });
            router.push("/cart");
            return;
          case "SHIPPING_OPTION_INVALID":
            toast.error("Opsi pengiriman berubah", { description: "Silakan pilih ulang jasa pengiriman." });
            setSelectedKey("");
            void ratesQuery.refetch();
            return;
          case "PAYMENT_GATEWAY_ERROR":
            toast.error("Pembayaran sedang gangguan, coba lagi beberapa saat.");
            return;
          case "VALIDATION_ERROR":
            for (const detail of error.details ?? []) {
              const field = detail.path ? API_FIELD_MAP[detail.path] : undefined;
              if (field) setError(field, { message: detail.message });
            }
            toast.error(error.message);
            return;
        }
      }
      toast.error(getErrorMessage(error));
    },
  });

  function onSubmit(values: CheckoutValues) {
    if (!cartQuery.data?.isValid) {
      toast.error("Keranjang sedang diperiksa, coba lagi sebentar.");
      return;
    }
    if (!selectedOption) {
      setShippingTouched(true);
      toast.error("Pilih jasa pengiriman terlebih dahulu.");
      return;
    }

    const areaLabel = values.manualMode
      ? `${values.district}, ${values.city}, ${values.province}. ${values.postalCode}`
      : values.areaLabel;

    mutation.mutate({
      customer: { name: values.name, phone: normalizePhone(values.phone), email: values.email },
      shipping: {
        address: values.address,
        areaId: values.manualMode ? null : values.areaId,
        areaLabel,
        postalCode: values.manualMode ? values.postalCode : values.areaPostalCode || null,
        city: values.manualMode ? values.city : values.areaCity || null,
        courierCode: selectedOption.courierCode,
        serviceCode: selectedOption.serviceCode,
      },
      notes: values.notes || null,
      items: payload,
    });
  }

  // ---------------- Render ----------------
  if (redirecting) {
    return (
      <div className="flex flex-col items-center py-24 text-center">
        <Loader2 className="size-8 animate-spin" />
        <p className="mt-4 text-lg font-medium">Mengalihkan ke halaman pembayaran…</p>
        <p className="mt-1 text-muted-foreground">Jangan tutup halaman ini.</p>
      </div>
    );
  }

  if (!hydrated) {
    return (
      <div className="grid gap-12 lg:grid-cols-[1fr_400px]">
        <div className="space-y-4">
          <Skeleton className="h-8 w-48" />
          <Skeleton className="h-12 w-full" />
          <Skeleton className="h-12 w-full" />
          <Skeleton className="h-12 w-full" />
        </div>
        <Skeleton className="h-80 rounded-lg" />
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="flex flex-col items-center py-16 text-center">
        <p className="text-xl font-medium">Keranjangmu kosong.</p>
        <Button asChild size="lg" className="mt-6">
          <Link href="/products">Mulai Belanja</Link>
        </Button>
      </div>
    );
  }

  const errors = formState.errors;
  const subtotal = cartQuery.data?.subtotal ?? items.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0);
  const shippingCost = selectedOption?.price ?? null;
  const isBusy = mutation.isPending || cartQuery.isFetching || isStale;

  return (
    <div className="grid gap-12 lg:grid-cols-[1fr_400px] lg:gap-16">
      <form id="checkout-form" noValidate onSubmit={form.handleSubmit(onSubmit)} className="space-y-10">
        <Section step={1} title="Informasi Penerima">
          <Field data-invalid={!!errors.name}>
            <FieldLabel htmlFor="name">Nama lengkap</FieldLabel>
            <Input id="name" autoComplete="name" className={inputClass} aria-invalid={!!errors.name} {...register("name")} />
            <FieldError errors={[errors.name]} />
          </Field>
          <div className="grid gap-5 sm:grid-cols-2">
            <Field data-invalid={!!errors.phone}>
              <FieldLabel htmlFor="phone">Nomor HP (WhatsApp)</FieldLabel>
              <Input
                id="phone"
                type="tel"
                inputMode="tel"
                autoComplete="tel"
                placeholder="08xxxxxxxxxx"
                className={inputClass}
                aria-invalid={!!errors.phone}
                {...register("phone")}
              />
              <FieldError errors={[errors.phone]} />
            </Field>
            <Field data-invalid={!!errors.email}>
              <FieldLabel htmlFor="email">Email</FieldLabel>
              <Input
                id="email"
                type="email"
                inputMode="email"
                autoComplete="email"
                placeholder="nama@email.com"
                className={inputClass}
                aria-invalid={!!errors.email}
                {...register("email")}
              />
              <FieldError errors={[errors.email]} />
            </Field>
          </div>
        </Section>

        <Section step={2} title="Alamat Pengiriman">
          {!manualMode ? (
            <Field data-invalid={!!errors.areaId}>
              <FieldLabel htmlFor="area">Kecamatan / Kota</FieldLabel>
              <AreaAutocomplete
                id="area"
                value={selectedArea}
                onSelect={handleAreaSelect}
                onUnavailable={handleAreaUnavailable}
                invalid={!!errors.areaId}
              />
              <FieldError errors={[errors.areaId]} />
            </Field>
          ) : (
            <div className="space-y-5 rounded-lg bg-surface p-4 sm:p-5">
              <p className="text-sm text-muted-foreground">
                Pencarian kecamatan sedang tidak tersedia. Isi data wilayah secara manual.{" "}
                <button
                  type="button"
                  className="font-medium text-foreground underline underline-offset-4"
                  onClick={() => setValue("manualMode", false)}
                >
                  Coba cari lagi
                </button>
              </p>
              <div className="grid gap-5 sm:grid-cols-2">
                <Field data-invalid={!!errors.district}>
                  <FieldLabel htmlFor="district">Kecamatan</FieldLabel>
                  <Input id="district" className={inputClass} aria-invalid={!!errors.district} {...register("district")} />
                  <FieldError errors={[errors.district]} />
                </Field>
                <Field data-invalid={!!errors.city}>
                  <FieldLabel htmlFor="city">Kota / Kabupaten</FieldLabel>
                  <Input id="city" autoComplete="address-level2" className={inputClass} aria-invalid={!!errors.city} {...register("city")} />
                  <FieldError errors={[errors.city]} />
                </Field>
                <Field data-invalid={!!errors.province}>
                  <FieldLabel htmlFor="province">Provinsi</FieldLabel>
                  <Input id="province" autoComplete="address-level1" className={inputClass} aria-invalid={!!errors.province} {...register("province")} />
                  <FieldError errors={[errors.province]} />
                </Field>
                <Field data-invalid={!!errors.postalCode}>
                  <FieldLabel htmlFor="postalCode">Kode pos</FieldLabel>
                  <Input
                    id="postalCode"
                    inputMode="numeric"
                    autoComplete="postal-code"
                    maxLength={5}
                    className={inputClass}
                    aria-invalid={!!errors.postalCode}
                    {...register("postalCode")}
                  />
                  <FieldError errors={[errors.postalCode]} />
                </Field>
              </div>
            </div>
          )}

          <Field data-invalid={!!errors.address}>
            <FieldLabel htmlFor="address">Alamat lengkap</FieldLabel>
            <Textarea
              id="address"
              rows={3}
              autoComplete="street-address"
              placeholder="Nama jalan, nomor rumah, RT/RW, patokan"
              className="min-h-24 px-4 py-3 text-[15px]"
              aria-invalid={!!errors.address}
              {...register("address")}
            />
            <FieldError errors={[errors.address]} />
          </Field>
          <Field data-invalid={!!errors.notes}>
            <FieldLabel htmlFor="notes">
              Catatan <span className="font-normal text-muted-foreground">(opsional)</span>
            </FieldLabel>
            <Textarea
              id="notes"
              rows={2}
              placeholder="Contoh: titip di pos satpam"
              className="px-4 py-3 text-[15px]"
              aria-invalid={!!errors.notes}
              {...register("notes")}
            />
            <FieldDescription>Maksimal 300 karakter.</FieldDescription>
            <FieldError errors={[errors.notes]} />
          </Field>
        </Section>

        <Section step={3} title="Jasa Pengiriman">
          <ShippingOptions
            quote={ratesQuery.data}
            isLoading={ratesQuery.isFetching}
            errorMessage={ratesQuery.isError ? getErrorMessage(ratesQuery.error, "Gagal menghitung ongkir.") : null}
            waitingForDestination={destination === null}
            value={effectiveKey}
            onChange={(option) => setSelectedKey(shippingOptionKey(option))}
            invalid={shippingTouched && !selectedOption}
          />
        </Section>
      </form>

      <aside className="lg:sticky lg:top-32 lg:self-start" aria-label="Ringkasan pesanan">
        <h2 className="text-2xl font-medium">Ringkasan Pesanan</h2>
        <OrderSummary
          className="mt-6"
          lines={items.map((item) => ({
            key: item.variantId,
            name: item.name,
            variant: `${item.size} / ${item.color}`,
            imageUrl: item.imageUrl,
            quantity: item.quantity,
            lineTotal: item.unitPrice * item.quantity,
          }))}
          subtotal={subtotal}
          shippingCost={shippingCost}
          shippingLabel={selectedOption ? `${selectedOption.courierName} ${selectedOption.serviceName}` : undefined}
          total={shippingCost === null ? null : subtotal + shippingCost}
          footer={
            <div className="space-y-3">
              <Button type="submit" form="checkout-form" size="xl" className="w-full" disabled={isBusy}>
                {mutation.isPending ? <Loader2 className="size-5 animate-spin" /> : <Lock className="size-4" />}
                {mutation.isPending ? "Memproses…" : "Bayar Sekarang"}
              </Button>
              <p className="text-center text-xs leading-5 text-muted-foreground">
                Pembayaran diproses aman oleh Midtrans (Virtual Account, QRIS, e-wallet, kartu).
                Batas waktu pembayaran 24 jam.
              </p>
            </div>
          }
        />
      </aside>
    </div>
  );
}
