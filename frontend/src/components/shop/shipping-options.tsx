"use client";

import { Loader2 } from "lucide-react";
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
      <p className="text-[15px] text-muted-foreground">
        Pilihan kurir dan ongkos kirim muncul setelah alamat tujuan diisi.
      </p>
    );
  }

  if (isLoading && !quote) {
    return (
      <p className="flex items-center gap-3 text-[15px] text-muted-foreground">
        <Loader2 className="size-4 shrink-0 animate-spin" />
        Menghitung ongkos kirim…
      </p>
    );
  }

  if (errorMessage) {
    return (
      <div className="rounded-lg bg-destructive/8 px-4 py-3 text-sm font-medium text-destructive" role="alert">
        {errorMessage}
      </div>
    );
  }

  if (!quote) return null;

  return (
    <div className={cn("space-y-3", isLoading && "opacity-60")}>
      {quote.isFallback && (
        <p className="text-sm text-muted-foreground">Kurir akan dipilihkan oleh toko.</p>
      )}
      <RadioGroup
        value={value}
        onValueChange={(key) => {
          const option = quote.options.find((candidate) => shippingOptionKey(candidate) === key);
          if (option) onChange(option);
        }}
        aria-invalid={invalid || undefined}
        className="gap-2"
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
                selected ? "border-foreground ring-1 ring-foreground" : "hover:border-foreground/40",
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
              <p className="font-medium whitespace-nowrap tabular-nums">{formatRupiah(option.price)}</p>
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
