import Link from "next/link";
import { PackageSearch, ShieldCheck, Truck } from "lucide-react";
import { CategoryTiles, type CategoryTile } from "@/components/shop/category-tiles";
import { HeroBanner } from "@/components/shop/hero-banner";
import { ProductGrid, ProductRail } from "@/components/shop/product-grid";
import { Reveal } from "@/components/shop/reveal";
import { Button } from "@/components/ui/button";
import { siteConfig } from "@/config/site";
import { serverGet, serverGetPaginated } from "@/lib/api-server";
import { buildCatalogHref } from "@/lib/catalog";
import type { Category, ProductSummary } from "@/types/api";

// Ikon poin keunggulan, urut sesuai `siteConfig.highlights` (kirim, bayar, lacak).
const HIGHLIGHT_ICONS = [Truck, ShieldCheck, PackageSearch];

const MAX_CATEGORY_TILES = 8;

async function safe<T>(promise: Promise<T>, fallback: T): Promise<T> {
  try {
    return await promise;
  } catch {
    return fallback;
  }
}

/** Foto ubin kategori = foto produk terbaru di kategori itu (yang sudah punya foto). */
async function getCategoryTiles(categories: Category[]): Promise<CategoryTile[]> {
  return Promise.all(
    categories.slice(0, MAX_CATEGORY_TILES).map(async (category) => {
      const result = await safe(
        serverGetPaginated<ProductSummary>(`/products?category=${encodeURIComponent(category.slug)}&limit=4`),
        null,
      );
      return { category, imageUrl: result?.data.find((product) => product.imageUrl)?.imageUrl ?? null };
    }),
  );
}

export default async function HomePage() {
  const [featured, newest, categories] = await Promise.all([
    safe(serverGetPaginated<ProductSummary>("/products?featured=true&limit=8"), null),
    safe(serverGetPaginated<ProductSummary>("/products?sort=newest&limit=10"), null),
    safe(serverGet<Category[]>("/categories"), [] as Category[]),
  ]);
  // Satu kategori saja tidak perlu bagian "Belanja per kategori".
  const tiles = categories.length >= 2 ? await getCategoryTiles(categories) : [];

  const featuredProducts = featured?.data ?? [];
  const newestProducts = newest?.data ?? [];
  // Hero menampilkan produk pilihan pertama; jika belum ada yang ditandai, produk terbaru.
  const heroProduct = featuredProducts[0] ?? newestProducts[0];

  // Produk di hero tidak diulang tepat di bawahnya (kecuali katalog masih sangat sedikit).
  const others = newestProducts.filter((product) => product.id !== heroProduct?.id);
  const railProducts = others.length >= 2 ? others : newestProducts;
  const picks = featuredProducts.filter((product) => product.id !== heroProduct?.id).slice(0, 4);
  const story = siteConfig.story;

  return (
    <>
      <HeroBanner product={heroProduct} />

      <div className="container-shop">
        <Reveal className="pt-12 lg:pt-20">
          {newest === null ? (
            <p className="py-6 text-muted-foreground">
              Produk sedang tidak dapat dimuat. Silakan muat ulang halaman.
            </p>
          ) : railProducts.length === 0 ? (
            <p className="py-6 text-lg font-medium">Produk akan segera hadir.</p>
          ) : (
            <ProductRail
              title="Baru masuk"
              titleId="newest-title"
              products={railProducts}
              action={
                <Link href={buildCatalogHref({})} className="link-underline text-[15px] font-medium">
                  Lihat semua<span className="max-sm:hidden"> ({newest.meta.total})</span>
                </Link>
              }
            />
          )}
        </Reveal>

        {tiles.length >= 2 && (
          <Reveal className="pt-14 lg:pt-24">
            <CategoryTiles tiles={tiles} />
          </Reveal>
        )}
      </div>

      <Reveal className="mt-14 lg:mt-24">
        <section aria-labelledby="story-title" className="bg-surface">
          <div className="container-shop grid gap-x-10 gap-y-6 py-14 lg:grid-cols-12 lg:py-24">
            <p className="label-caps lg:col-span-12">{story.eyebrow}</p>
            <h2 id="story-title" className="display text-[clamp(2.5rem,11vw,3.75rem)] lg:col-span-8 lg:text-[clamp(3.75rem,6vw,6.25rem)]">
              {story.title}
            </h2>
            <div className="lg:col-span-4 lg:self-end">
              <p className="max-w-md text-base leading-7 text-foreground/80">{story.body}</p>
              <Button asChild variant="outline" size="lg" className="mt-6 bg-transparent hover:bg-transparent">
                <Link href={story.cta.href}>{story.cta.label}</Link>
              </Button>
            </div>
          </div>
        </section>
      </Reveal>

      <div className="container-shop">
        {picks.length >= 2 && (
          <Reveal className="pt-14 lg:pt-24">
            <section aria-labelledby="featured-title">
              <div className="mb-5 flex items-end justify-between gap-4">
                <h2 id="featured-title" className="section-title">
                  Pilihan toko
                </h2>
                <Link href={buildCatalogHref({ featured: true })} className="link-underline text-[15px] font-medium">
                  Lihat semua
                </Link>
              </div>
              <ProductGrid products={picks} columns={4} showFeaturedLabel={false} />
            </section>
          </Reveal>
        )}

        <Reveal className="pt-14 lg:pt-24">
          <section aria-label="Informasi belanja">
            <ul className="grid gap-x-8 gap-y-6 border-t pt-10 sm:grid-cols-3">
              {siteConfig.highlights.map((item, index) => {
                const Icon = HIGHLIGHT_ICONS[index] ?? Truck;
                return (
                  <li key={item.title} className="flex gap-4 sm:flex-col sm:gap-5">
                    <span className="flex size-12 shrink-0 items-center justify-center rounded-full bg-surface">
                      <Icon className="size-[22px]" strokeWidth={1.6} aria-hidden />
                    </span>
                    <div>
                      <h3 className="font-semibold">{item.title}</h3>
                      <p className="mt-1 max-w-xs text-[15px] leading-6 text-muted-foreground">{item.description}</p>
                    </div>
                  </li>
                );
              })}
            </ul>
          </section>
        </Reveal>
      </div>
    </>
  );
}
