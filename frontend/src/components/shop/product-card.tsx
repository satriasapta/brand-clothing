import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight, Shirt } from "lucide-react";
import { formatRupiah } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { ProductSummary } from "@/types/api";

/** Kotak gambar produk berlatar abu muda; ikon placeholder jika belum ada foto. */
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
    <div className={cn("relative overflow-hidden bg-surface", className)}>
      {src ? (
        // Gambar /uploads disajikan Nginx (bukan folder public) → unoptimized.
        <Image
          src={src}
          alt={alt}
          fill
          unoptimized
          priority={priority}
          sizes={sizes}
          className={cn("object-cover", hoverZoom && "transition-transform duration-500 group-hover:scale-[1.03]")}
        />
      ) : (
        <div className="flex h-full w-full items-center justify-center text-foreground/15" aria-hidden>
          <Shirt className="size-1/3 max-h-24 max-w-24" strokeWidth={0.8} />
        </div>
      )}
    </div>
  );
}

export function ProductCard({ product, priority }: { product: ProductSummary; priority?: boolean }) {
  const hasRange = product.priceMax > product.price;

  return (
    <Link href={`/products/${product.slug}`} className="group block focus-visible:outline-2 focus-visible:outline-offset-4">
      <ProductImageBox
        src={product.imageUrl}
        alt={product.name}
        priority={priority}
        hoverZoom
        className="aspect-[4/5]"
      />
      <div className="mt-3 pr-2">
        <div className="flex items-start justify-between gap-3">
          <div>
            {!product.inStock ? (
              <p className="text-[15px] font-medium text-destructive">Habis</p>
            ) : product.isFeatured ? (
              <p className="text-[15px] font-medium text-highlight">Unggulan</p>
            ) : null}
            <h3 className="text-[15px] leading-snug font-medium">{product.name}</h3>
            <p className="text-[15px] leading-snug text-muted-foreground">{product.category.name}</p>
            <p className="mt-2 text-[15px] font-medium">
              {hasRange && <span className="font-normal text-muted-foreground">Mulai </span>}
              {formatRupiah(product.price)}
            </p>
          </div>
          {product.inStock && (
            <span
              className="mt-1 inline-flex size-9 shrink-0 items-center justify-center rounded-full border border-border text-foreground/60 transition-all group-hover:border-foreground group-hover:bg-foreground group-hover:text-background"
              aria-hidden
            >
              <ArrowUpRight className="size-4 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
            </span>
          )}
        </div>
      </div>
    </Link>
  );
}
