import Link from "next/link";
import type { ReactNode } from "react";

/** Kerangka halaman Masuk & Buat Akun: form di kiri, keterangan singkat di kanan (desktop). */
export function AuthShell({
  title,
  intro,
  footer,
  children,
}: {
  title: string;
  intro: string;
  footer: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="container-shop grid gap-12 pt-10 pb-8 sm:pt-16 lg:grid-cols-12 lg:gap-10">
      <div className="lg:col-span-5 xl:col-span-4">
        <h1 className="heading-display text-4xl sm:text-5xl">{title}</h1>
        <p className="mt-4 text-[15px] leading-7 text-muted-foreground">{intro}</p>
        <div className="mt-8">{children}</div>
        <p className="mt-6 text-[15px] text-muted-foreground">{footer}</p>
      </div>

      <aside className="lg:col-span-5 lg:col-start-8 lg:pt-3">
        <h2 className="label-caps">Dengan akun</h2>
        <dl className="mt-4 border-t text-[15px]">
          <div className="border-b py-4">
            <dt className="font-medium">Alamat tersimpan</dt>
            <dd className="mt-1 leading-6 text-muted-foreground">
              Nama penerima, nomor HP, dan alamat cukup diisi sekali. Bisa simpan beberapa alamat.
            </dd>
          </div>
          <div className="border-b py-4">
            <dt className="font-medium">Riwayat pesanan</dt>
            <dd className="mt-1 leading-6 text-muted-foreground">
              Status dan nomor resi semua pesanan ada di satu halaman.
            </dd>
          </div>
          <div className="border-b py-4">
            <dt className="font-medium">Tetap bisa tanpa akun</dt>
            <dd className="mt-1 leading-6 text-muted-foreground">
              Belanja sebagai tamu tetap bisa. Pesanan tamu dicek lewat{" "}
              <Link href="/orders/lookup" className="link-underline text-foreground">
                Cek Pesanan
              </Link>
              .
            </dd>
          </div>
        </dl>
      </aside>
    </div>
  );
}
