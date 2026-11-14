import Image from "next/image";
import Link from "next/link";
import { Shirt } from "lucide-react";
import { formatRupiah } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { ProductSummary } from "@/types/api";

/**
 * Bidang gambar produk berlatar abu netral. Foto dikecilkan otomatis oleh Next (lihat `images` di
 * next.config.ts) sesuai `sizes`, jadi HP tidak mengunduh file ukuran asli.
 */
export function ProductImageBox({
  src,
  alt,
  className,
  sizes = "(min-width: 1024px) 25vw, 50vw",
  preload,
  eager,
  hoverZoom,
}: {
  src: string | null | undefined;
  alt: string;
  className?: string;
  sizes?: string;
  /** Gambar utama halaman (LCP): dimuat lebih dulu lewat <link rel="preload">. */
  preload?: boolean;
  /** Gambar di layar pertama: jangan ditunda (lazy). */
  eager?: boolean;
  hoverZoom?: boolean;
}) {
  return (
    <div className={cn("@container relative overflow-hidden bg-surface", className)}>
      {src ? (
        <Image
          src={src}
          alt={alt}
          fill
          sizes={sizes}
          preload={preload}
          loading={preload ? undefined : eager ? "eager" : "lazy"}
          className={cn(
            "object-cover",
            hoverZoom && "transition-transform duration-700 ease-smooth group-hover:scale-[1.04]",
          )}
        />
      ) : (
        // Belum ada foto: ikon samar; keterangan hanya di bidang yang cukup lebar.
        <>
          <Shirt className="absolute inset-0 m-auto size-1/4 text-foreground/10" strokeWidth={1} aria-hidden />
          <span
            className="absolute inset-x-0 bottom-0 hidden p-3 text-xs text-muted-foreground @[9rem]:block"
            aria-hidden
          >
            Foto menyusul
          </span>
        </>
      )}
    </div>
  );
}

export function ProductCard({
  product,
  eager,
  inset,
  showFeaturedLabel = true,
}: {
  product: ProductSummary;
  eager?: boolean;
  /** Kartu menempel ke tepi layar HP (grid katalog) → teksnya diberi jarak tepi sendiri. */
  inset?: boolean;
  showFeaturedLabel?: boolean;
}) {
  const hasRange = product.priceMax > product.price;

  return (
    <Link href={`/products/${product.slug}`} className="group block">
      <div className="relative">
        <ProductImageBox
          src={product.imageUrl}
          alt={product.name}
          eager={eager}
          hoverZoom
          className={cn("aspect-[4/5]", !product.inStock && "opacity-60")}
        />
        {!product.inStock && (
          <span className="absolute top-2.5 left-2.5 rounded-full bg-background px-2.5 py-1 text-xs font-medium">
            Habis
          </span>
        )}
      </div>
      <div className={cn("pt-3 pb-1", inset && "px-3 sm:px-0")}>
        {showFeaturedLabel && product.isFeatured && product.inStock && (
          <p className="mb-0.5 text-[13px] leading-snug font-medium text-highlight">Pilihan toko</p>
        )}
        <h3 className="line-clamp-2 text-[15px] leading-snug font-medium">{product.name}</h3>
        <p className="text-sm leading-snug text-muted-foreground">{product.category.name}</p>
        <p className="mt-1.5 text-[15px] leading-snug font-medium tabular-nums">
          {hasRange && <span className="font-normal text-muted-foreground">dari </span>}
          {formatRupiah(product.price)}
        </p>
      </div>
    </Link>
  );
}
