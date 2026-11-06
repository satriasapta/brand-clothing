"use client";

// NOTE(scope): batas error global agar kegagalan API tampil sebagai pesan ramah, bukan layar kosong.

import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function GlobalError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <main className="container-shop flex flex-1 flex-col items-center justify-center py-24 text-center">
      <h1 className="heading-display text-5xl sm:text-6xl">Terjadi Kendala</h1>
      <p className="mt-4 max-w-md text-muted-foreground">
        Halaman ini sedang tidak dapat dimuat. Silakan coba lagi beberapa saat lagi.
      </p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <Button size="lg" onClick={reset}>
          Coba Lagi
        </Button>
        <Button asChild size="lg" variant="outline">
          <Link href="/">Ke Beranda</Link>
        </Button>
      </div>
    </main>
  );
}
