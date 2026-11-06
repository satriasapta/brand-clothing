"use client";

import { Info, Loader2, Truck } from "lucide-react";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { formatRupiah, formatWeight } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { ShippingOption, ShippingQuote } from "@/types/api";

export function shippingOptionKey(option: Pick<ShippingOption, "courierCode" | "serviceCode">): string {
  return `${option.courierCode}:${option.serviceCode}`;
}

export function ShippingOptions({
  quote,
  isLoading,
  errorMessage,
  waitingForDestination,
  value,
  onChange,
  invalid,
}: {
  quote: ShippingQuote | undefined;
  isLoading: boolean;
  errorMessage: string | null;
  waitingForDestination: boolean;
  value: string;
  onChange: (option: ShippingOption) => void;
  invalid?: boolean;
}) {
  if (waitingForDestination) {
    return (
      <div className="flex items-center gap-3 rounded-lg bg-surface px-4 py-5 text-[15px] text-muted-foreground">
        <Truck className="size-5 shrink-0" />
        Pilih kecamatan tujuan untuk melihat ongkos kirim.
      </div>
    );
  }

  if (isLoading && !quote) {
    return (
      <div className="flex items-center gap-3 rounded-lg bg-surface px-4 py-5 text-[15px] text-muted-foreground">
        <Loader2 className="size-5 shrink-0 animate-spin" />
        Menghitung ongkos kirim…
      </div>
    );
  }

  if (errorMessage) {
    return (
      <div className="rounded-lg border border-destructive/40 px-4 py-4 text-sm text-destructive" role="alert">
        {errorMessage}
      </div>
    );
  }

  if (!quote) return null;

  return (
    <div className={cn("space-y-3", isLoading && "opacity-60")}>
      {quote.isFallback && (
        <p className="flex items-start gap-2 text-sm text-muted-foreground">
          <Info className="mt-0.5 size-4 shrink-0" />
          Kurir akan dipilihkan oleh toko.
        </p>
      )}
      <RadioGroup
        value={value}
        onValueChange={(key) => {
          const option = quote.options.find((candidate) => shippingOptionKey(candidate) === key);
          if (option) onChange(option);
        }}
        aria-invalid={invalid || undefined}
        className="gap-3"
      >
        {quote.options.map((option) => {
          const key = shippingOptionKey(option);
          const selected = value === key;
          return (
            <label
              key={key}
              htmlFor={`ship-${key}`}
              className={cn(
                "flex cursor-pointer items-center gap-4 rounded-lg border px-4 py-4 transition-colors",
                selected ? "border-foreground ring-1 ring-foreground" : "hover:border-foreground/50",
                invalid && !value && "border-destructive",
              )}
            >
              <RadioGroupItem id={`ship-${key}`} value={key} />
              <div className="min-w-0 flex-1">
                <p className="font-medium">
                  {option.courierName} <span className="font-normal text-muted-foreground">· {option.serviceName}</span>
                </p>
                <p className="text-sm text-muted-foreground">
                  {option.etd ? `Estimasi ${option.etd}` : (option.description ?? "Estimasi tidak tersedia")}
                </p>
              </div>
              <p className="font-medium whitespace-nowrap">{formatRupiah(option.price)}</p>
            </label>
          );
        })}
      </RadioGroup>
      <p className="text-xs text-muted-foreground">
        Berat paket {formatWeight(quote.totalWeightGram)} · dihitung {formatWeight(quote.chargeableWeightGram)}
      </p>
    </div>
  );
}
