import type { Metadata } from "next";
import { CatalogChips, CatalogSidebar, SearchChip, SortSelect } from "@/components/shop/catalog-filters";
import { CatalogPagination, ProductGrid } from "@/components/shop/product-grid";
import { serverGet, serverGetPaginated } from "@/lib/api-server";
import { buildCatalogHref, parseSort, type CatalogParams } from "@/lib/catalog";
import type { Category, ProductSummary } from "@/types/api";

const PAGE_SIZE = 12;

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

function first(value: string | string[] | undefined): string | undefined {
  const raw = Array.isArray(value) ? value[0] : value;
  const trimmed = raw?.trim();
  return trimmed ? trimmed : undefined;
}

function parseParams(raw: Record<string, string | string[] | undefined>): CatalogParams {
  const page = Number(first(raw.page) ?? 1);
  return {
    category: first(raw.category),
    search: first(raw.search)?.slice(0, 100),
    sort: parseSort(first(raw.sort)),
    featured: first(raw.featured) === "true",
    page: Number.isInteger(page) && page > 0 ? page : 1,
  };
}

async function getCategories(): Promise<Category[]> {
  try {
    return await serverGet<Category[]>("/categories");
  } catch {
    return [];
  }
}

function titleFor(params: CatalogParams, categories: Category[]): string {
  if (params.search) return `Hasil pencarian “${params.search}”`;
  if (params.featured) return "Pilihan toko";
  const category = categories.find((item) => item.slug === params.category);
  return category?.name ?? "Semua produk";
}

export async function generateMetadata({ searchParams }: { searchParams: SearchParams }): Promise<Metadata> {
  const params = parseParams(await searchParams);
  const categories = await getCategories();
  return {
    title: titleFor(params, categories),
    alternates: { canonical: buildCatalogHref({ category: params.category, featured: params.featured }) },
  };
}

export default async function CatalogPage({ searchParams }: { searchParams: SearchParams }) {
  const params = parseParams(await searchParams);

  const query = new URLSearchParams({ page: String(params.page), limit: String(PAGE_SIZE) });
  if (params.category) query.set("category", params.category);
  if (params.search) query.set("search", params.search);
  if (params.featured) query.set("featured", "true");
  if (params.sort) query.set("sort", params.sort);

  const [categories, result] = await Promise.all([
    getCategories(),
    serverGetPaginated<ProductSummary>(`/products?${query.toString()}`),
  ]);

  return (
    <div className="container-shop pb-8">
      <div className="pt-6 pb-2 lg:pt-10 lg:pb-3">
        <h1 className="heading-display text-3xl sm:text-4xl">{titleFor(params, categories)}</h1>
        <p className="mt-1.5 text-sm text-muted-foreground tabular-nums lg:hidden">{result.meta.total} produk</p>
      </div>

      {/* Menempel di bawah header; ikut naik ke tepi atas saat header tersembunyi. */}
      <div className="sticky-under-header z-30 -mx-[var(--gutter)] bg-background px-[var(--gutter)] py-2">
        <div className="flex items-center gap-2">
          <CatalogChips categories={categories} current={params} />
          <div className="hidden min-w-0 flex-1 items-center gap-4 lg:flex">
            <p className="text-sm text-muted-foreground tabular-nums">{result.meta.total} produk</p>
            <SearchChip current={params} />
          </div>
          <SortSelect current={params} />
        </div>
      </div>

      <div className="mt-3 lg:mt-4 lg:grid lg:grid-cols-[200px_minmax(0,1fr)] lg:gap-10">
        <CatalogSidebar categories={categories} current={params} />
        <div>
          <h2 className="sr-only">Daftar produk</h2>
          <ProductGrid
            products={result.data}
            emptyMessage={params.search ? "Produk yang kamu cari tidak ditemukan." : "Belum ada produk di kategori ini."}
          />
          <CatalogPagination
            page={result.meta.page}
            totalPages={result.meta.totalPages}
            hrefForPage={(page) => buildCatalogHref({ ...params, page })}
          />
        </div>
      </div>
    </div>
  );
}
