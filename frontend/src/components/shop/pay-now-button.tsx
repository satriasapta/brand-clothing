import { CreditCard } from "lucide-react";
import { Button } from "@/components/ui/button";

/** Mengarah ke halaman pembayaran Midtrans (snapRedirectUrl tersimpan — Snap dibuat sekali per pesanan). */
export function PayNowButton({ redirectUrl, className }: { redirectUrl: string; className?: string }) {
  return (
    <Button asChild size="xl" className={className}>
      <a href={redirectUrl}>
        <CreditCard className="size-5" /> Bayar Sekarang
      </a>
    </Button>
  );
}
