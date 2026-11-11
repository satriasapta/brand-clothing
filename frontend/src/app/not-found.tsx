import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <main className="container-shop flex flex-1 flex-col justify-center py-24">
      <p className="label-caps">Galat 404</p>
      <h1 className="heading-display mt-3 max-w-2xl text-4xl sm:text-6xl">Halaman tidak ditemukan</h1>
      <p className="mt-4 max-w-md text-muted-foreground">
        Halaman yang kamu cari mungkin sudah dipindahkan atau tidak tersedia.
      </p>
      <div className="mt-8 flex flex-wrap gap-3">
        <Button asChild size="lg">
          <Link href="/">Ke beranda</Link>
        </Button>
        <Button asChild size="lg" variant="outline">
          <Link href="/products">Lihat produk</Link>
        </Button>
      </div>
    </main>
  );
}
