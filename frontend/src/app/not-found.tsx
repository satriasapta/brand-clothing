import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <main className="container-shop flex flex-1 flex-col items-center justify-center py-24 text-center">
      <p className="text-sm font-medium text-muted-foreground">404</p>
      <h1 className="heading-display mt-3 text-5xl sm:text-7xl">Halaman tidak ditemukan</h1>
      <p className="mt-4 max-w-md text-muted-foreground">
        Halaman yang kamu cari mungkin sudah dipindahkan atau tidak tersedia.
      </p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <Button asChild size="lg">
          <Link href="/">Kembali ke Beranda</Link>
        </Button>
        <Button asChild size="lg" variant="outline">
          <Link href="/products">Lihat Produk</Link>
        </Button>
      </div>
    </main>
  );
}
