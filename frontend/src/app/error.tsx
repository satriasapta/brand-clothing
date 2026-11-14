"use client";

// NOTE(scope): batas error global agar kegagalan API tampil sebagai pesan ramah, bukan layar kosong.

import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function GlobalError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <main className="container-shop flex flex-1 flex-col justify-center py-24">
      <h1 className="display max-w-3xl text-[clamp(2.75rem,11vw,6rem)]">Halaman gagal dimuat</h1>
      <p className="mt-4 max-w-md text-muted-foreground">
        Halaman ini sedang tidak dapat dimuat. Silakan coba lagi beberapa saat lagi.
      </p>
      <div className="mt-8 flex flex-wrap gap-3">
        <Button size="xl" onClick={reset}>
          Coba lagi
        </Button>
        <Button asChild size="xl" variant="outline">
          <Link href="/">Ke beranda</Link>
        </Button>
      </div>
    </main>
  );
}
