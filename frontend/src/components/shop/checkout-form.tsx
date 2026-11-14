"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Loader2 } from "lucide-react";
import { useEffect, useMemo, useRef, useState, type FormEvent, type ReactNode } from "react";
import { FormProvider, useForm, useWatch, type FieldPath } from "react-hook-form";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { accountKeys, useCustomer } from "@/lib/account";
import { ApiError, api, getErrorMessage } from "@/lib/api-client";
import { formatRupiah } from "@/lib/format";
import { cn } from "@/lib/utils";
import {
  checkoutSchema,
  emptyAddressFields,
  isValidPostalCode,
  toAddressPayload,
  type CheckoutValues,
} from "@/lib/validators";
import { toCartPayload, useCartStore } from "@/store/cart-store";
import type {
  CreateOrderPayload,
  CreateOrderResult,
  SavedAddress,
  SavedAddressPayload,
  ShippingQuote,
} from "@/types/api";
import { AddressFields, AddressSummary, inputClass } from "./address-fields";
import { useCartValidation } from "./cart-view";
import { OrderSummary } from "./order-summary";
import { ShippingOptions, shippingOptionKey } from "./shipping-options";
import { StickyActionBar } from "./sticky-action-bar";

/** Nilai pilihan "kirim ke alamat lain" di daftar alamat tersimpan. */
const NEW_ADDRESS = "new";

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

type Recipient = CreateOrderPayload["customer"];
type Destination = Omit<CreateOrderPayload["shipping"], "courierCode" | "serviceCode">;

function Section({ title, aside, children }: { title: string; aside?: ReactNode; children: ReactNode }) {
  return (
    <section className="border-t pt-6">
      <div className="flex items-baseline justify-between gap-4">
        <h2 className="text-xl font-semibold tracking-tight">{title}</h2>
        {aside && <div className="text-sm">{aside}</div>}
      </div>
      <div className="mt-6 space-y-5">{children}</div>
    </section>
  );
}

function SavedAddressPicker({
  addresses,
  value,
  onChange,
}: {
  addresses: SavedAddress[];
  value: string;
  onChange: (value: string) => void;
}) {
  const optionClass = (selected: boolean) =>
    cn(
      "flex cursor-pointer items-start gap-4 rounded-lg border px-4 py-4 transition-colors",
      selected ? "border-foreground ring-1 ring-foreground" : "hover:border-foreground/40",
    );

  return (
    <RadioGroup value={value} onValueChange={onChange} aria-label="Alamat pengiriman" className="gap-2">
      {addresses.map((address) => {
        const selected = value === address.id;
        return (
          <label key={address.id} htmlFor={`addr-${address.id}`} className={optionClass(selected)}>
            <RadioGroupItem id={`addr-${address.id}`} value={address.id} className="mt-1" />
            <div className="min-w-0 flex-1">
              {(address.label || address.isDefault) && (
                <p className="label-caps mb-1">
                  {[address.label, address.isDefault ? "Alamat utama" : null].filter(Boolean).join(" · ")}
                </p>
              )}
              <AddressSummary address={address} />
            </div>
          </label>
        );
      })}
      <label htmlFor="addr-new" className={cn(optionClass(value === NEW_ADDRESS), "items-center")}>
        <RadioGroupItem id="addr-new" value={NEW_ADDRESS} />
        <span className="text-[15px] font-medium">Kirim ke alamat lain</span>
      </label>
    </RadioGroup>
  );
}

export function CheckoutForm() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { customer } = useCustomer();
  const { hydrated, items, query: cartQuery, isStale } = useCartValidation();
  const clearCart = useCartStore((state) => state.clear);

  const [addressChoice, setAddressChoice] = useState<string | null>(null);
  const [selectedKey, setSelectedKey] = useState("");
  const [shippingTouched, setShippingTouched] = useState(false);
  const [redirecting, setRedirecting] = useState(false);
  const submitRef = useRef<HTMLDivElement>(null);

  const form = useForm<CheckoutValues>({
    resolver: zodResolver(checkoutSchema),
    defaultValues: {
      ...emptyAddressFields,
      name: customer?.name ?? "",
      phone: customer?.phone ?? "",
      email: customer?.email ?? "",
      notes: "",
      saveAddress: true,
    },
    mode: "onTouched",
  });
  const { register, control, setValue, setError, getValues, formState } = form;
  const manualMode = useWatch({ control, name: "manualMode" });
  const manualPostalCode = useWatch({ control, name: "postalCode" });
  const areaId = useWatch({ control, name: "areaId" });

  // Sesi baru diketahui setelah form terpasang (jarang) → isi field yang masih kosong.
  useEffect(() => {
    if (!customer) return;
    const values = getValues();
    if (!values.email) setValue("email", customer.email);
    if (!values.name) setValue("name", customer.name);
    if (!values.phone && customer.phone) setValue("phone", customer.phone);
  }, [customer, getValues, setValue]);

  // ---------------- Alamat tersimpan ----------------
  const addressesQuery = useQuery({
    queryKey: accountKeys.addresses,
    queryFn: ({ signal }) => api.get<SavedAddress[]>("/account/addresses", { signal }),
    enabled: customer !== null,
  });
  const addresses = useMemo(
    () => (customer ? (addressesQuery.data ?? []) : []),
    [customer, addressesQuery.data],
  );
  const addressesLoading = customer !== null && addressesQuery.isPending;

  // Pilihan pembeli jika masih ada; selain itu alamat utama (urutan pertama dari server).
  const choiceIsValid =
    addressChoice === NEW_ADDRESS || addresses.some((address) => address.id === addressChoice);
  const effectiveChoice = choiceIsValid && addressChoice ? addressChoice : (addresses[0]?.id ?? NEW_ADDRESS);
  const savedAddress = addresses.find((address) => address.id === effectiveChoice) ?? null;

  // ---------------- Ongkir ----------------
  const payload = useMemo(() => toCartPayload(items), [items]);
  const destination = useMemo(() => {
    if (addressesLoading) return null;
    if (savedAddress) {
      if (savedAddress.areaId) return { destinationAreaId: savedAddress.areaId, destinationPostalCode: null };
      return savedAddress.postalCode
        ? { destinationAreaId: null, destinationPostalCode: savedAddress.postalCode }
        : null;
    }
    if (manualMode) {
      return isValidPostalCode(manualPostalCode)
        ? { destinationAreaId: null, destinationPostalCode: manualPostalCode.trim() }
        : null;
    }
    return areaId ? { destinationAreaId: areaId, destinationPostalCode: null } : null;
  }, [addressesLoading, savedAddress, manualMode, manualPostalCode, areaId]);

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

  // ---------------- Submit ----------------
  const mutation = useMutation({
    mutationFn: async ({
      order,
      addressToSave,
    }: {
      order: CreateOrderPayload;
      addressToSave: SavedAddressPayload | null;
    }) => {
      if (addressToSave) {
        // Gagal menyimpan alamat tidak boleh menggagalkan pesanan (server juga menolak duplikat).
        await api
          .post<SavedAddress>("/account/addresses", addressToSave)
          .then(() => queryClient.invalidateQueries({ queryKey: accountKeys.addresses }))
          .catch(() => undefined);
      }
      return api.post<CreateOrderResult>("/orders", order);
    },
    onSuccess: (result) => {
      setRedirecting(true);
      clearCart();
      void queryClient.invalidateQueries({ queryKey: ["account", "orders"] });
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

  function placeOrder(
    recipient: Recipient,
    shipTo: Destination,
    notes: string,
    addressToSave: SavedAddressPayload | null,
  ) {
    if (!cartQuery.data?.isValid) {
      toast.error("Keranjang sedang diperiksa, coba lagi sebentar.");
      return;
    }
    if (!selectedOption) {
      setShippingTouched(true);
      toast.error("Pilih jasa pengiriman terlebih dahulu.");
      return;
    }
    mutation.mutate({
      order: {
        customer: recipient,
        shipping: {
          ...shipTo,
          courierCode: selectedOption.courierCode,
          serviceCode: selectedOption.serviceCode,
        },
        notes: notes || null,
        items: payload,
      },
      addressToSave,
    });
  }

  /** Alamat baru (tamu, atau pembeli login yang memilih "alamat lain"). */
  function submitNewAddress(values: CheckoutValues) {
    const { recipientName, phone, ...shipTo } = toAddressPayload(values);
    placeOrder(
      { name: recipientName, phone, email: values.email },
      shipTo,
      values.notes,
      customer && values.saveAddress ? { label: null, recipientName, phone, ...shipTo } : null,
    );
  }

  /** Alamat tersimpan: field alamat tidak dipakai, jadi validasi form dilewati. */
  function submitSavedAddress(event: FormEvent) {
    event.preventDefault();
    if (!savedAddress || !customer) return;

    const notes = getValues("notes").trim();
    if (notes.length > 300) {
      setError("notes", { message: "Catatan maksimal 300 karakter" });
      return;
    }
    placeOrder(
      { name: savedAddress.recipientName, phone: savedAddress.phone, email: customer.email },
      {
        address: savedAddress.address,
        areaId: savedAddress.areaId,
        areaLabel: savedAddress.areaLabel,
        postalCode: savedAddress.postalCode,
        city: savedAddress.city,
      },
      notes,
      null,
    );
  }

  // ---------------- Render ----------------
  if (redirecting) {
    return (
      <div className="py-24">
        <Loader2 className="size-6 animate-spin" />
        <p className="mt-5 text-xl font-semibold tracking-tight">Mengalihkan ke halaman pembayaran…</p>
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
        <Skeleton className="h-80" />
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="rounded-xl bg-surface px-6 py-10 sm:px-10">
        <p className="text-xl font-semibold tracking-tight">Belum ada yang bisa di-checkout.</p>
        <p className="mt-1 text-muted-foreground">Keranjangmu masih kosong.</p>
        <Button asChild size="lg" className="mt-6">
          <Link href="/products">Lihat produk</Link>
        </Button>
      </div>
    );
  }

  const errors = formState.errors;
  const subtotal = cartQuery.data?.subtotal ?? items.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0);
  const shippingCost = selectedOption?.price ?? null;
  const isBusy = mutation.isPending || cartQuery.isFetching || isStale || addressesLoading;
  const total = shippingCost === null ? null : subtotal + shippingCost;

  return (
    <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_400px] lg:gap-16">
      <FormProvider {...form}>
        <form
          id="checkout-form"
          noValidate
          onSubmit={savedAddress ? submitSavedAddress : form.handleSubmit(submitNewAddress)}
          className="space-y-10"
        >
          {!customer && (
            <Section
              title="Kontak"
              aside={
                <span className="text-muted-foreground">
                  Punya akun?{" "}
                  <Link href="/login?next=/checkout" className="link-underline text-foreground">
                    Masuk
                  </Link>
                </span>
              }
            >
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
                <FieldDescription>
                  Masuk dulu kalau ingin alamat tersimpan dan tidak perlu mengisinya lagi di pesanan berikutnya.
                </FieldDescription>
                <FieldError errors={[errors.email]} />
              </Field>
            </Section>
          )}

          <Section
            title="Alamat pengiriman"
            aside={
              customer ? (
                <span className="text-muted-foreground">
                  <span className="max-sm:hidden">{customer.email}</span>
                  {addresses.length > 0 && (
                    <>
                      <span className="max-sm:hidden"> · </span>
                      <Link href="/account/addresses" className="link-underline text-foreground">
                        Kelola alamat
                      </Link>
                    </>
                  )}
                </span>
              ) : undefined
            }
          >
            {addressesLoading ? (
              <div className="space-y-3">
                <Skeleton className="h-24 w-full" />
                <Skeleton className="h-14 w-full" />
              </div>
            ) : (
              <>
                {addresses.length > 0 && (
                  <SavedAddressPicker addresses={addresses} value={effectiveChoice} onChange={setAddressChoice} />
                )}

                {!savedAddress && (
                  <>
                    <AddressFields />
                    {customer && (
                      <label className="flex cursor-pointer items-center gap-3 text-[15px]">
                        <input type="checkbox" className="size-4 accent-foreground" {...register("saveAddress")} />
                        Simpan alamat ini untuk pesanan berikutnya
                      </label>
                    )}
                  </>
                )}
              </>
            )}

            <Field data-invalid={!!errors.notes}>
              <FieldLabel htmlFor="notes">
                Catatan untuk kurir <span className="font-normal text-muted-foreground">(opsional)</span>
              </FieldLabel>
              <Textarea
                id="notes"
                rows={2}
                maxLength={300}
                placeholder="Contoh: titip di pos satpam"
                className="px-3.5 py-3 text-base md:text-base"
                aria-invalid={!!errors.notes}
                {...register("notes")}
              />
              <FieldError errors={[errors.notes]} />
            </Field>
          </Section>

          <Section title="Jasa pengiriman">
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
      </FormProvider>

      <aside
        className="transition-[top] duration-300 ease-smooth lg:sticky lg:self-start"
        style={{ top: "calc(var(--header-offset) + 1.5rem)" }}
        aria-label="Ringkasan pesanan"
      >
        <div className="rounded-xl bg-surface p-5 sm:p-6">
          <h2 className="text-xl font-semibold tracking-tight">Ringkasan pesanan</h2>
          <OrderSummary
            className="mt-5"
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
            total={total}
            footer={
              <div ref={submitRef} className="space-y-3">
                <Button type="submit" form="checkout-form" size="xl" className="w-full" disabled={isBusy}>
                  {mutation.isPending && <Loader2 className="size-5 animate-spin" />}
                  {mutation.isPending ? "Memproses…" : "Lanjut ke pembayaran"}
                </Button>
                <p className="text-xs leading-5 text-muted-foreground">
                  Pembayaran diproses Midtrans: Virtual Account, QRIS, e-wallet, atau kartu. Batas waktu bayar 24 jam.
                </p>
              </div>
            }
          />
        </div>
      </aside>

      {/* HP: total + tombol bayar menempel di bawah selama tombol di ringkasan belum terlihat. */}
      <StickyActionBar watch={submitRef}>
        <div className="flex items-center gap-3">
          <div className="min-w-0 flex-1">
            <p className="text-xs text-muted-foreground">{total === null ? "Subtotal, belum termasuk ongkir" : "Total"}</p>
            <p className="text-base leading-tight font-semibold tabular-nums">{formatRupiah(total ?? subtotal)}</p>
          </div>
          <Button type="submit" form="checkout-form" size="lg" className="shrink-0 px-6" disabled={isBusy}>
            {mutation.isPending && <Loader2 className="animate-spin" aria-hidden />}
            {mutation.isPending ? "Memproses…" : "Bayar"}
          </Button>
        </div>
      </StickyActionBar>
    </div>
  );
}
