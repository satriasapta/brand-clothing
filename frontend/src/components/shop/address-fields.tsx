"use client";

import { useCallback, useId, useMemo } from "react";
import { useFormContext, useWatch } from "react-hook-form";
import { toast } from "sonner";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import type { AddressFieldValues } from "@/lib/validators";
import type { Area } from "@/types/api";
import { AreaAutocomplete } from "./area-autocomplete";

// 16px di semua ukuran layar: di bawah itu iOS Safari otomatis memperbesar halaman saat kolom difokus.
export const inputClass = "h-12 px-3.5 text-base md:text-base";

/**
 * Field penerima + alamat (nama, HP, kecamatan, alamat lengkap). Dipakai checkout dan buku alamat;
 * form induk harus dibungkus <FormProvider> dan nilainya memuat AddressFieldValues.
 */
export function AddressFields() {
  const uid = useId();
  const {
    register,
    control,
    setValue,
    formState: { errors },
  } = useFormContext<AddressFieldValues>();

  const manualMode = useWatch({ control, name: "manualMode" });
  const areaId = useWatch({ control, name: "areaId" });
  const areaLabel = useWatch({ control, name: "areaLabel" });

  const selectedArea = useMemo<Area | null>(
    () =>
      areaId ? { id: areaId, name: areaLabel, district: null, city: null, province: null, postalCode: null } : null,
    [areaId, areaLabel],
  );

  const handleAreaUnavailable = useCallback(() => {
    setValue("manualMode", true);
    toast.info("Pencarian kecamatan sedang tidak tersedia", {
      id: "area-unavailable",
      description: "Silakan isi kecamatan, kota, provinsi, dan kode pos secara manual.",
    });
  }, [setValue]);

  function handleAreaSelect(area: Area) {
    setValue("areaId", area.id, { shouldValidate: true, shouldDirty: true });
    setValue("areaLabel", area.name);
    setValue("areaCity", area.city ?? "");
    setValue("areaPostalCode", area.postalCode ?? "");
  }

  const id = (name: string) => `${uid}-${name}`;

  return (
    <>
      <div className="grid gap-5 sm:grid-cols-2">
        <Field data-invalid={!!errors.name}>
          <FieldLabel htmlFor={id("name")}>Nama penerima</FieldLabel>
          <Input
            id={id("name")}
            autoComplete="name"
            className={inputClass}
            aria-invalid={!!errors.name}
            {...register("name")}
          />
          <FieldError errors={[errors.name]} />
        </Field>
        <Field data-invalid={!!errors.phone}>
          <FieldLabel htmlFor={id("phone")}>Nomor HP (WhatsApp)</FieldLabel>
          <Input
            id={id("phone")}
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
      </div>

      {!manualMode ? (
        <Field data-invalid={!!errors.areaId}>
          <FieldLabel htmlFor={id("area")}>Kecamatan / kota</FieldLabel>
          <AreaAutocomplete
            id={id("area")}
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
            Pencarian kecamatan sedang tidak tersedia, jadi wilayah diisi manual.{" "}
            <button type="button" className="link-underline text-foreground" onClick={() => setValue("manualMode", false)}>
              Coba cari lagi
            </button>
          </p>
          <div className="grid gap-5 sm:grid-cols-2">
            <Field data-invalid={!!errors.district}>
              <FieldLabel htmlFor={id("district")}>Kecamatan</FieldLabel>
              <Input id={id("district")} className={inputClass} aria-invalid={!!errors.district} {...register("district")} />
              <FieldError errors={[errors.district]} />
            </Field>
            <Field data-invalid={!!errors.city}>
              <FieldLabel htmlFor={id("city")}>Kota / kabupaten</FieldLabel>
              <Input
                id={id("city")}
                autoComplete="address-level2"
                className={inputClass}
                aria-invalid={!!errors.city}
                {...register("city")}
              />
              <FieldError errors={[errors.city]} />
            </Field>
            <Field data-invalid={!!errors.province}>
              <FieldLabel htmlFor={id("province")}>Provinsi</FieldLabel>
              <Input
                id={id("province")}
                autoComplete="address-level1"
                className={inputClass}
                aria-invalid={!!errors.province}
                {...register("province")}
              />
              <FieldError errors={[errors.province]} />
            </Field>
            <Field data-invalid={!!errors.postalCode}>
              <FieldLabel htmlFor={id("postalCode")}>Kode pos</FieldLabel>
              <Input
                id={id("postalCode")}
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
        <FieldLabel htmlFor={id("address")}>Alamat lengkap</FieldLabel>
        <Textarea
          id={id("address")}
          rows={3}
          autoComplete="street-address"
          placeholder="Nama jalan, nomor rumah, RT/RW, patokan"
          className="min-h-24 px-3.5 py-3 text-base md:text-base"
          aria-invalid={!!errors.address}
          {...register("address")}
        />
        <FieldError errors={[errors.address]} />
      </Field>
    </>
  );
}

/** Blok alamat tersimpan (kartu pilihan checkout & daftar buku alamat). */
export function AddressSummary({
  address,
}: {
  address: { recipientName: string; phone: string; address: string; areaLabel: string };
}) {
  return (
    <div className="text-[15px] leading-6">
      <p className="font-medium">
        {address.recipientName} <span className="font-normal text-muted-foreground">· {address.phone}</span>
      </p>
      <p className="text-foreground/80">{address.address}</p>
      <p className="text-foreground/80">{address.areaLabel}</p>
    </div>
  );
}
