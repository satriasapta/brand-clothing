"use client";

import { useQuery } from "@tanstack/react-query";
import { Check, Copy, ExternalLink, Loader2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { api, getErrorMessage, toQueryString } from "@/lib/api-client";
import { formatDateWIB } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { TrackingInfo } from "@/types/api";

export function CopyButton({ value, label = "Salin" }: { value: string; label?: string }) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      toast.success("Nomor resi disalin");
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error("Gagal menyalin, salin secara manual.");
    }
  }

  return (
    <Button type="button" variant="outline" size="lg" onClick={copy} aria-label={`${label} ${value}`}>
      {copied ? <Check /> : <Copy />}
      {copied ? "Disalin" : label}
    </Button>
  );
}

export function TrackingTimeline({
  orderNumber,
  token,
  trackingNumber,
  courierName,
  fallbackTrackingUrl,
}: {
  orderNumber: string;
  token: string;
  trackingNumber: string;
  courierName: string;
  fallbackTrackingUrl: string | null;
}) {
  const query = useQuery({
    queryKey: ["order-tracking", orderNumber, trackingNumber],
    queryFn: ({ signal }) =>
      api.get<TrackingInfo>(`/orders/${encodeURIComponent(orderNumber)}/tracking${toQueryString({ token })}`, {
        signal,
      }),
    staleTime: 5 * 60_000,
  });

  const officialUrl = query.data?.officialTrackingUrl ?? fallbackTrackingUrl;

  return (
    <div className="rounded-xl border p-5 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-sm text-muted-foreground">Nomor resi {courierName}</p>
          <p className="mt-1 text-xl font-medium tracking-wide tabular-nums">{trackingNumber}</p>
        </div>
        <CopyButton value={trackingNumber} />
      </div>

      <div className="mt-6 border-t pt-6">
        <h3 className="label-caps">Riwayat pengiriman</h3>
        {query.isPending ? (
          <p className="mt-4 flex items-center gap-2 text-sm text-muted-foreground">
            <Loader2 className="size-4 animate-spin" /> Memuat riwayat pengiriman…
          </p>
        ) : query.isError ? (
          <p className="mt-4 text-sm text-muted-foreground">{getErrorMessage(query.error)}</p>
        ) : query.data.source === "unavailable" || query.data.history.length === 0 ? (
          <p className="mt-4 text-sm text-muted-foreground">
            Riwayat pengiriman belum tersedia. Silakan cek langsung di situs resmi kurir.
          </p>
        ) : (
          <ol className="mt-5 space-y-0">
            {query.data.history.map((entry, index) => (
              <li key={`${entry.updatedAt}-${index}`} className="relative flex gap-4 pb-6 last:pb-0">
                {index < query.data.history.length - 1 && (
                  <span className="absolute top-3 left-[5px] h-full w-px bg-border" aria-hidden />
                )}
                <span
                  className={cn(
                    "relative mt-1.5 size-[11px] shrink-0 rounded-full",
                    index === 0 ? "bg-foreground" : "border-2 border-border bg-background",
                  )}
                  aria-hidden
                />
                <div className="text-sm">
                  <p className={cn(index === 0 ? "font-medium" : "text-foreground/80")}>{entry.note || entry.status}</p>
                  <p className="mt-0.5 text-muted-foreground">{formatDateWIB(entry.updatedAt)}</p>
                </div>
              </li>
            ))}
          </ol>
        )}
      </div>

      {officialUrl && (
        <Button asChild variant="outline" size="lg" className="mt-6 w-full sm:w-auto">
          <a href={officialUrl} target="_blank" rel="noopener noreferrer">
            Lacak di situs resmi {courierName} <ExternalLink />
          </a>
        </Button>
      )}
    </div>
  );
}
