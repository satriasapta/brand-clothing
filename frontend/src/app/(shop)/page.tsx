import Link from "next/link";
import { CreditCard, PackageSearch, Truck } from "lucide-react";
import { HeroBanner } from "@/components/shop/hero-banner";
import { ProductGrid, ProductRail } from "@/components/shop/product-grid";
import { siteConfig } from "@/config/site";
import { serverGet, serverGetPaginated } from "@/lib/api-server";
import { buildCatalogHref } from "@/lib/catalog";
import { cn } from "@/lib/utils";
import type { Category, ProductSummary } from "@/types/api";

async function safe<T>(promise: Promise<T>, fallback: T): Promise<T> {
  try {
    return await promise;
  } catch {
    return fallback;
  }
}

function SectionHeader({ id, title, href, linkLabel }: { id: string; title: string; href: string; linkLabel: string }) {
  return (
    <div className="mb-6 flex items-end justify-between gap-4">
      <h2 id={id} className="text-2xl font-medium">
        {title}
      </h2>
      <Link href={href} className="shrink-0 text-[15px] font-medium underline-offset-4 hover:underline">
        {linkLabel}
      </Link>
    </div>
  );
}

const HIGHLIGHT_ICONS = [Truck, CreditCard, PackageSearch];

/** Kolom tile kategori di desktop menyesuaikan jumlah kategori (maks. 4). */
const CATEGORY_COLUMNS: Record<number, string> = {
  0: "",
  1: "lg:grid-cols-1",
  2: "lg:grid-cols-2",
  3: "lg:grid-cols-3",
  4: "lg:grid-cols-4",
};

export default async function HomePage() {
  const [featured, newest, categories] = await Promise.all([
    safe(serverGetPaginated<ProductSummary>("/products?featured=true&limit=8"), null),
    safe(serverGetPaginated<ProductSummary>("/products?sort=newest&limit=8"), null),
    safe(serverGet<Category[]>("/categories"), [] as Category[]),
  ]);

  return (
    <>
      <HeroBanner />

      {featured && featured.data.length > 0 && (
        <section className="container-shop pt-6 pb-16" aria-labelledby="featured-title">
          <SectionHeader
            id="featured-title"
            title="Produk Unggulan"
            href={buildCatalogHref({ featured: true })}
            linkLabel="Lihat semua"
          />
          <ProductRail products={featured.data} />
        </section>
      )}

      {categories.length > 0 && (
        <section className="container-shop pb-16" aria-label="Belanja per kategori">
          <h2 className="mb-6 text-2xl font-medium">Belanja per Kategori</h2>
          <div className={cn("grid grid-cols-2 gap-2 sm:gap-4", CATEGORY_COLUMNS[Math.min(categories.length, 4)])}>
            {categories.map((category) => (
              <Link
                key={category.id}
                href={buildCatalogHref({ category: category.slug })}
                className={cn(
                  "group flex aspect-[4/3] flex-col justify-end bg-surface p-5 transition-colors hover:bg-[#ebebeb] sm:p-6",
                  categories.length <= 2 && "lg:aspect-[16/7] lg:p-10",
                )}
              >
                <span className="heading-display text-3xl sm:text-4xl">{category.name}</span>
                <span className="mt-2 text-sm font-medium text-muted-foreground group-hover:text-foreground">
                  Belanja sekarang →
                </span>
              </Link>
            ))}
          </div>
        </section>
      )}

      <section className="container-shop pb-16" aria-labelledby="newest-title">
        <SectionHeader id="newest-title" title="Produk Terbaru" href={buildCatalogHref({})} linkLabel="Lihat semua" />
        {newest ? (
          <ProductGrid products={newest.data} columns={4} emptyMessage="Produk akan segera hadir." />
        ) : (
          <p className="bg-surface px-6 py-16 text-center text-muted-foreground">
            Produk sedang tidak dapat dimuat. Silakan muat ulang halaman.
          </p>
        )}
      </section>

      <section className="container-shop" aria-label="Keunggulan">
        <div className="grid gap-8 bg-surface px-6 py-10 sm:grid-cols-3 sm:px-10">
          {siteConfig.highlights.map((item, index) => {
            const Icon = HIGHLIGHT_ICONS[index % HIGHLIGHT_ICONS.length];
            return (
              <div key={item.title} className="flex gap-4">
                <Icon className="mt-0.5 size-6 shrink-0" strokeWidth={1.5} />
                <div>
                  <h3 className="font-medium">{item.title}</h3>
                  <p className="mt-1 text-sm leading-6 text-muted-foreground">{item.description}</p>
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </>
  );
}
