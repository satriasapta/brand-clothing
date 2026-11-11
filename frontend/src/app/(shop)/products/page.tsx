import type { Metadata } from "next";
import { CatalogSidebar, CatalogToolbar } from "@/components/shop/catalog-filters";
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
      <div className="sticky top-14 z-30 -mx-4 flex flex-wrap items-center justify-between gap-x-3 gap-y-1 bg-background px-4 py-3 sm:-mx-6 sm:px-6 lg:top-16 lg:-mx-10 lg:px-10 lg:py-4">
        <h1 className="text-xl font-semibold tracking-tight sm:text-2xl">
          {titleFor(params, categories)}{" "}
          <span className="text-sm font-normal tracking-normal text-muted-foreground tabular-nums">
            {result.meta.total} produk
          </span>
        </h1>
        <CatalogToolbar categories={categories} current={params} />
      </div>

      <div className="mt-3 lg:grid lg:grid-cols-[180px_minmax(0,1fr)] lg:gap-10">
        <CatalogSidebar categories={categories} current={params} />
        <div>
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
