import Image from "next/image";
import Link from "next/link";
import { formatRupiah } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { ProductSummary } from "@/types/api";

/** Bidang gambar produk berlatar abu hangat; keterangan kecil jika belum ada foto. */
export function ProductImageBox({
  src,
  alt,
  className,
  sizes = "(min-width: 1024px) 25vw, 50vw",
  priority,
  hoverZoom,
}: {
  src: string | null | undefined;
  alt: string;
  className?: string;
  sizes?: string;
  priority?: boolean;
  hoverZoom?: boolean;
}) {
  return (
    <div className={cn("@container relative overflow-hidden bg-surface", className)}>
      {src ? (
        // Gambar /uploads disajikan Nginx (bukan folder public) → unoptimized.
        <Image
          src={src}
          alt={alt}
          fill
          unoptimized
          priority={priority}
          sizes={sizes}
          className={cn(
            "object-cover",
            hoverZoom && "transition-transform duration-700 ease-out group-hover:scale-[1.025]",
          )}
        />
      ) : (
        // Hanya tampil di bidang yang cukup lebar; thumbnail kecil cukup bidang polos.
        <span className="absolute inset-x-0 bottom-0 hidden p-3 text-xs text-foreground/40 @[9rem]:block" aria-hidden>
          Foto menyusul
        </span>
      )}
    </div>
  );
}

export function ProductCard({ product, priority }: { product: ProductSummary; priority?: boolean }) {
  const hasRange = product.priceMax > product.price;

  return (
    <Link href={`/products/${product.slug}`} className="group block focus-visible:outline-2 focus-visible:outline-offset-4">
      <div className="relative">
        <ProductImageBox
          src={product.imageUrl}
          alt={product.name}
          priority={priority}
          hoverZoom
          className={cn("aspect-[4/5]", !product.inStock && "opacity-60")}
        />
        {!product.inStock && (
          <span className="absolute top-2 left-2 bg-background px-2 py-1 text-[11px] font-medium tracking-wide uppercase">
            Habis
          </span>
        )}
      </div>
      <div className="mt-3 flex flex-col gap-x-4 gap-y-0.5 text-sm sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <h3 className="leading-snug font-medium group-hover:underline group-hover:underline-offset-4">{product.name}</h3>
          <p className="leading-snug text-muted-foreground">{product.category.name}</p>
        </div>
        <p className="shrink-0 leading-snug tabular-nums">
          {hasRange && <span className="text-muted-foreground">dari </span>}
          {formatRupiah(product.price)}
        </p>
      </div>
    </Link>
  );
}
