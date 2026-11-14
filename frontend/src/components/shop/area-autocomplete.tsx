"use client";

import { useQuery } from "@tanstack/react-query";
import { Check, ChevronsUpDown, Loader2, MapPin } from "lucide-react";
import { useEffect, useState } from "react";
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { useDebounce } from "@/hooks/use-debounce";
import { ApiError, api, toQueryString } from "@/lib/api-client";
import { cn } from "@/lib/utils";
import type { Area } from "@/types/api";

const MIN_QUERY_LENGTH = 3;

/**
 * Autocomplete kecamatan via GET /shipping/areas.
 * Debounce 300 ms, minimal 3 karakter; request sebelumnya dibatalkan otomatis (AbortSignal TanStack Query).
 * Jika API mengembalikan 503 SHIPPING_AREA_UNAVAILABLE → `onUnavailable()` (mode isi manual).
 */
export function AreaAutocomplete({
  value,
  onSelect,
  onUnavailable,
  invalid,
  id,
}: {
  value: Area | null;
  onSelect: (area: Area) => void;
  onUnavailable: () => void;
  invalid?: boolean;
  id?: string;
}) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const debounced = useDebounce(search.trim(), 300);
  const enabled = debounced.length >= MIN_QUERY_LENGTH;

  const query = useQuery({
    queryKey: ["shipping-areas", debounced.toLowerCase()],
    queryFn: ({ signal }) => api.get<Area[]>(`/shipping/areas${toQueryString({ q: debounced })}`, { signal }),
    enabled,
    staleTime: 5 * 60_000,
  });

  useEffect(() => {
    if (query.error instanceof ApiError && query.error.code === "SHIPPING_AREA_UNAVAILABLE") {
      onUnavailable();
    }
  }, [query.error, onUnavailable]);

  const typing = search.trim() !== debounced;
  const results = query.data ?? [];

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          id={id}
          type="button"
          data-invalid={invalid || undefined}
          className={cn(
            "flex h-12 w-full items-center gap-3 rounded-md border border-input bg-background px-4 text-left text-base outline-none focus-visible:border-foreground focus-visible:ring-1 focus-visible:ring-foreground",
            invalid && "border-destructive",
          )}
        >
          <MapPin className="size-4 shrink-0 text-muted-foreground" />
          <span className={cn("flex-1 truncate", !value && "text-muted-foreground")}>
            {value ? value.name : "Cari kecamatan atau kota…"}
          </span>
          <ChevronsUpDown className="size-4 shrink-0 text-muted-foreground" />
        </button>
      </PopoverTrigger>
      <PopoverContent className="w-(--radix-popover-trigger-width) min-w-72 p-0" align="start">
        <Command shouldFilter={false}>
          <CommandInput
            value={search}
            onValueChange={setSearch}
            placeholder="Ketik minimal 3 huruf, contoh: Kebayoran"
            maxLength={50}
            // 16px di HP: mencegah iOS memperbesar halaman saat kolom pencarian difokus.
            className="text-base md:text-sm"
          />
          <CommandList>
            {!enabled ? (
              <div className="px-3 py-6 text-center text-sm text-muted-foreground">
                Ketik minimal {MIN_QUERY_LENGTH} huruf nama kecamatan atau kota.
              </div>
            ) : query.isFetching || typing ? (
              <div className="flex items-center justify-center gap-2 px-3 py-6 text-sm text-muted-foreground">
                <Loader2 className="size-4 animate-spin" /> Mencari…
              </div>
            ) : query.isError ? (
              <div className="px-3 py-6 text-center text-sm text-destructive">
                Pencarian gagal. Coba lagi atau isi alamat secara manual.
              </div>
            ) : (
              <>
                <CommandEmpty>Kecamatan tidak ditemukan.</CommandEmpty>
                <CommandGroup>
                  {results.map((area) => (
                    <CommandItem
                      key={area.id}
                      value={area.id}
                      onSelect={() => {
                        onSelect(area);
                        setOpen(false);
                      }}
                      className="min-h-11 items-start py-2.5"
                    >
                      <Check className={cn("mt-0.5 size-4", value?.id === area.id ? "opacity-100" : "opacity-0")} />
                      <span className="leading-snug">{area.name}</span>
                    </CommandItem>
                  ))}
                </CommandGroup>
              </>
            )}
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}
