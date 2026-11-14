import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import type { ReactNode } from "react";
import { Button, buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { ProductSummary } from "@/types/api";
import { ProductCard } from "./product-card";
import { ScrollRail } from "./scroll-rail";

export function ProductGrid({
  products,
  columns = 3,
  emptyMessage = "Belum ada produk.",
  showFeaturedLabel = true,
}: {
  products: ProductSummary[];
  columns?: 3 | 4;
  emptyMessage?: string;
  showFeaturedLabel?: boolean;
}) {
  if (products.length === 0) {
    return (
      <div className="py-12">
        <p className="text-xl font-semibold tracking-tight">{emptyMessage}</p>
        <p className="mt-1 text-muted-foreground">Coba kategori lain, atau lihat seluruh koleksi.</p>
        <Button asChild size="lg" className="mt-6">
          <Link href="/products">Lihat semua produk</Link>
        </Button>
      </div>
    );
  }

  return (
    // HP: dua kolom yang menempel ke tepi layar supaya foto tampil sebesar mungkin.
    <div
      className={cn(
        "bleed-mobile grid grid-cols-2 gap-x-[3px] gap-y-7 sm:gap-x-4 sm:gap-y-10",
        columns === 4 ? "md:grid-cols-3 xl:grid-cols-4" : "lg:grid-cols-3",
      )}
    >
      {products.map((product, index) => (
        <ProductCard
          key={product.id}
          product={product}
          eager={index < 4}
          inset
          showFeaturedLabel={showFeaturedLabel}
        />
      ))}
    </div>
  );
}

/** Deretan produk geser: ±1,5 kartu terlihat di HP, 4 kartu di desktop. */
export function ProductRail({
  title,
  titleId,
  action,
  products,
  className,
}: {
  title: string;
  titleId: string;
  action?: ReactNode;
  products: ProductSummary[];
  className?: string;
}) {
  return (
    <ScrollRail title={title} titleId={titleId} action={action} className={className}>
      {products.map((product) => (
        <div
          key={product.id}
          className="w-[64%] shrink-0 snap-start sm:w-[38%] md:w-[30%] lg:w-[calc((100%-3rem)/4)]"
        >
          <ProductCard product={product} />
        </div>
      ))}
    </ScrollRail>
  );
}

export function CatalogPagination({
  page,
  totalPages,
  hrefForPage,
}: {
  page: number;
  totalPages: number;
  hrefForPage: (page: number) => string;
}) {
  if (totalPages <= 1) return null;

  const pages = new Set<number>([1, totalPages, page - 1, page, page + 1]);
  const visible = [...pages].filter((value) => value >= 1 && value <= totalPages).sort((a, b) => a - b);
  const step = cn(buttonVariants({ variant: "ghost", size: "icon-lg" }), "size-11");

  return (
    <nav aria-label="Halaman" className="mt-12 flex items-center justify-center gap-1.5">
      {page > 1 ? (
        <Link href={hrefForPage(page - 1)} className={step} aria-label="Halaman sebelumnya">
          <ChevronLeft aria-hidden />
        </Link>
      ) : (
        <span className={cn(step, "opacity-30")} aria-hidden>
          <ChevronLeft />
        </span>
      )}
      {visible.map((value, index) => (
        <span key={value} className="flex items-center gap-1.5">
          {index > 0 && value - visible[index - 1] > 1 && (
            <span className="px-1 text-muted-foreground" aria-hidden>
              …
            </span>
          )}
          <Link
            href={hrefForPage(value)}
            aria-label={`Halaman ${value}`}
            aria-current={value === page ? "page" : undefined}
            className={cn(
              buttonVariants({ variant: value === page ? "default" : "ghost", size: "icon-lg" }),
              "size-11 text-[15px] tabular-nums",
            )}
          >
            {value}
          </Link>
        </span>
      ))}
      {page < totalPages ? (
        <Link href={hrefForPage(page + 1)} className={step} aria-label="Halaman berikutnya">
          <ChevronRight aria-hidden />
        </Link>
      ) : (
        <span className={cn(step, "opacity-30")} aria-hidden>
          <ChevronRight />
        </span>
      )}
    </nav>
  );
}
