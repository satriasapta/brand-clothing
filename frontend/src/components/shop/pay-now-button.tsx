import { Button } from "@/components/ui/button";

/** Mengarah ke halaman pembayaran Midtrans (snapRedirectUrl tersimpan — Snap dibuat sekali per pesanan). */
export function PayNowButton({ redirectUrl, className }: { redirectUrl: string; className?: string }) {
  return (
    <Button asChild size="xl" className={className}>
      <a href={redirectUrl}>
        Bayar sekarang
      </a>
    </Button>
  );
}
