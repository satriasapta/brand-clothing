import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <main className="container-shop flex flex-1 flex-col justify-center py-24">
      <p className="label-caps">Galat 404</p>
      <h1 className="display mt-4 max-w-3xl text-[clamp(2.75rem,11vw,6rem)]">Halaman tidak ditemukan</h1>
      <p className="mt-4 max-w-md text-muted-foreground">
        Halaman yang kamu cari mungkin sudah dipindahkan atau tidak tersedia.
      </p>
      <div className="mt-8 flex flex-wrap gap-3">
        <Button asChild size="xl">
          <Link href="/">Ke beranda</Link>
        </Button>
        <Button asChild size="xl" variant="outline">
          <Link href="/products">Lihat produk</Link>
        </Button>
      </div>
    </main>
  );
}
