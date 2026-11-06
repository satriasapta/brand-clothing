import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { ProductSummary } from "@/types/api";
import { ProductCard } from "./product-card";

export function ProductGrid({
  products,
  columns = 3,
  emptyMessage = "Belum ada produk.",
}: {
  products: ProductSummary[];
  columns?: 3 | 4;
  emptyMessage?: string;
}) {
  if (products.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center bg-surface px-6 py-20 text-center">
        <p className="text-lg font-medium">{emptyMessage}</p>
        <Link href="/products" className="mt-3 text-sm font-medium underline underline-offset-4">
          Lihat semua produk
        </Link>
      </div>
    );
  }

  return (
    <div
      className={cn(
        "grid grid-cols-2 gap-x-2 gap-y-10 sm:gap-x-4",
        columns === 4 ? "md:grid-cols-3 xl:grid-cols-4" : "lg:grid-cols-3",
      )}
    >
      {products.map((product, index) => (
        <ProductCard key={product.id} product={product} priority={index < 4} />
      ))}
    </div>
  );
}

/** Baris produk geser-horizontal di HP, grid 4 kolom di desktop. */
export function ProductRail({ products }: { products: ProductSummary[] }) {
  return (
    <div className="scrollbar-none -mx-4 flex snap-x snap-mandatory gap-2 overflow-x-auto px-4 sm:-mx-6 sm:gap-4 sm:px-6 lg:mx-0 lg:grid lg:grid-cols-4 lg:overflow-visible lg:px-0">
      {products.map((product) => (
        <div key={product.id} className="w-[72%] shrink-0 snap-start sm:w-[42%] lg:w-auto">
          <ProductCard product={product} />
        </div>
      ))}
    </div>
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

  return (
    <nav aria-label="Halaman" className="mt-14 flex items-center justify-center gap-1">
      {page > 1 ? (
        <Link href={hrefForPage(page - 1)} className={buttonVariants({ variant: "ghost", size: "icon-lg" })} aria-label="Halaman sebelumnya">
          <ChevronLeft />
        </Link>
      ) : (
        <span className={cn(buttonVariants({ variant: "ghost", size: "icon-lg" }), "opacity-30")} aria-hidden>
          <ChevronLeft />
        </span>
      )}
      {visible.map((value, index) => (
        <span key={value} className="flex items-center">
          {index > 0 && value - visible[index - 1] > 1 && <span className="px-2 text-muted-foreground">…</span>}
          <Link
            href={hrefForPage(value)}
            aria-current={value === page ? "page" : undefined}
            className={buttonVariants({ variant: value === page ? "default" : "ghost", size: "icon-lg" })}
          >
            {value}
          </Link>
        </span>
      ))}
      {page < totalPages ? (
        <Link href={hrefForPage(page + 1)} className={buttonVariants({ variant: "ghost", size: "icon-lg" })} aria-label="Halaman berikutnya">
          <ChevronRight />
        </Link>
      ) : (
        <span className={cn(buttonVariants({ variant: "ghost", size: "icon-lg" }), "opacity-30")} aria-hidden>
          <ChevronRight />
        </span>
      )}
    </nav>
  );
}
