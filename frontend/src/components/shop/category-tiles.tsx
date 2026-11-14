import Link from "next/link";
import { buildCatalogHref } from "@/lib/catalog";
import { cn } from "@/lib/utils";
import type { Category } from "@/types/api";
import { ProductImageBox } from "./product-card";
import { ScrollRail } from "./scroll-rail";

export interface CategoryTile {
  category: Category;
  /** Foto produk terbaru di kategori ini; null → ubin polos. */
  imageUrl: string | null;
}

/** Ubin kategori bergambar dengan label pil putih; di HP berupa deretan geser. */
export function CategoryTiles({ tiles }: { tiles: CategoryTile[] }) {
  const count = tiles.length;
  // Lebar ubin mengikuti jumlah kategori supaya baris desktop selalu terisi penuh.
  const itemWidth =
    count === 2
      ? "w-[calc(50%-0.375rem)] sm:w-[calc(50%-0.5rem)]"
      : count === 3
        ? "w-[70%] sm:w-[42%] lg:w-[calc((100%-2rem)/3)]"
        : "w-[70%] sm:w-[42%] lg:w-[calc((100%-3rem)/4)]";
  const ratio = count === 2 ? "aspect-[3/4] md:aspect-[16/11]" : "aspect-[4/5]";
  const sizes =
    count === 2 ? "50vw" : count === 3 ? "(min-width: 1024px) 33vw, 70vw" : "(min-width: 1024px) 25vw, 70vw";

  return (
    <ScrollRail title="Belanja per kategori" titleId="categories-title">
      {tiles.map(({ category, imageUrl }) => (
        <Link
          key={category.id}
          href={buildCatalogHref({ category: category.slug })}
          className={cn("group relative block shrink-0 snap-start", itemWidth)}
        >
          <ProductImageBox src={imageUrl} alt="" hoverZoom sizes={sizes} className={ratio} />
          <span className="absolute bottom-3 left-3 inline-flex h-10 max-w-[calc(100%-1.5rem)] items-center rounded-full bg-background px-5 text-[15px] font-medium sm:bottom-4 sm:left-4">
            <span className="truncate">{category.name}</span>
          </span>
        </Link>
      ))}
    </ScrollRail>
  );
}
