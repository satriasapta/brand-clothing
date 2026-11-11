import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { HeroBanner } from "@/components/shop/hero-banner";
import { ProductGrid, ProductRail } from "@/components/shop/product-grid";
import { siteConfig } from "@/config/site";
import { serverGet, serverGetPaginated } from "@/lib/api-server";
import { buildCatalogHref } from "@/lib/catalog";
import type { Category, ProductSummary } from "@/types/api";

async function safe<T>(promise: Promise<T>, fallback: T): Promise<T> {
  try {
    return await promise;
  } catch {
    return fallback;
  }
}

function SectionHeader({ id, title, href, linkLabel }: { id: string; title: string; href?: string; linkLabel?: string }) {
  return (
    <div className="mb-6 flex items-baseline justify-between gap-4 border-t border-foreground pt-4">
      <h2 id={id} className="text-xl font-semibold tracking-tight sm:text-2xl">
        {title}
      </h2>
      {href && linkLabel && (
        <Link href={href} className="link-underline shrink-0 text-sm">
          {linkLabel}
        </Link>
      )}
    </div>
  );
}

export default async function HomePage() {
  const [featured, newest, categories] = await Promise.all([
    safe(serverGetPaginated<ProductSummary>("/products?featured=true&limit=8"), null),
    safe(serverGetPaginated<ProductSummary>("/products?sort=newest&limit=8"), null),
    safe(serverGet<Category[]>("/categories"), [] as Category[]),
  ]);

  const featuredProducts = featured?.data ?? [];
  const newestProducts = newest?.data ?? [];
  // Hero menampilkan produk pilihan; jika belum ada yang ditandai, pakai produk terbaru.
  const heroProducts = featuredProducts.length > 0 ? featuredProducts : newestProducts;

  return (
    <>
      <HeroBanner products={heroProducts} />

      <section className="container-shop pb-16 lg:pb-24" aria-labelledby="newest-title">
        <SectionHeader
          id="newest-title"
          title="Baru masuk"
          href={buildCatalogHref({})}
          linkLabel={newest ? `Lihat semua (${newest.meta.total})` : "Lihat semua"}
        />
        {newest ? (
          <ProductGrid products={newestProducts} columns={4} emptyMessage="Produk akan segera hadir." />
        ) : (
          <p className="py-10 text-muted-foreground">Produk sedang tidak dapat dimuat. Silakan muat ulang halaman.</p>
        )}
      </section>

      {categories.length > 0 && (
        <section className="container-shop pb-16 lg:pb-24" aria-labelledby="categories-title">
          <h2 id="categories-title" className="label-caps mb-3">
            Kategori
          </h2>
          <ul className="border-t border-foreground">
            {categories.map((category) => (
              <li key={category.id}>
                <Link
                  href={buildCatalogHref({ category: category.slug })}
                  className="group flex items-center justify-between gap-6 border-b py-5 sm:py-7"
                >
                  <span className="heading-display text-3xl transition-transform duration-300 ease-out group-hover:translate-x-2 sm:text-5xl">
                    {category.name}
                  </span>
                  <ArrowRight
                    className="size-5 shrink-0 text-muted-foreground transition-colors group-hover:text-foreground sm:size-6"
                    strokeWidth={1.5}
                    aria-hidden
                  />
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      {featuredProducts.length > 2 && (
        <section className="container-shop pb-16 lg:pb-24" aria-labelledby="featured-title">
          <SectionHeader
            id="featured-title"
            title="Pilihan toko"
            href={buildCatalogHref({ featured: true })}
            linkLabel="Lihat semua"
          />
          <ProductRail products={featuredProducts} />
        </section>
      )}

      <section className="container-shop" aria-label="Informasi belanja">
        <dl className="grid gap-x-5 gap-y-8 sm:grid-cols-3">
          {siteConfig.highlights.map((item) => (
            <div key={item.title} className="border-t border-foreground pt-4">
              <dt className="font-medium">{item.title}</dt>
              <dd className="mt-1.5 max-w-xs text-sm leading-6 text-muted-foreground">{item.description}</dd>
            </div>
          ))}
        </dl>
      </section>
    </>
  );
}
