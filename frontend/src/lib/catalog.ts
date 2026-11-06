// Helper URL katalog — dipakai Server & Client Component.

export type CatalogSort = "newest" | "price_asc" | "price_desc";

export const SORT_OPTIONS: { value: CatalogSort; label: string }[] = [
  { value: "newest", label: "Terbaru" },
  { value: "price_asc", label: "Harga: Termurah" },
  { value: "price_desc", label: "Harga: Termahal" },
];

export interface CatalogParams {
  category?: string;
  search?: string;
  sort?: CatalogSort;
  featured?: boolean;
  page?: number;
}

export function buildCatalogHref(params: CatalogParams): string {
  const query = new URLSearchParams();
  if (params.category) query.set("category", params.category);
  if (params.search) query.set("search", params.search);
  if (params.featured) query.set("featured", "true");
  if (params.sort && params.sort !== "newest") query.set("sort", params.sort);
  if (params.page && params.page > 1) query.set("page", String(params.page));
  const qs = query.toString();
  return qs ? `/products?${qs}` : "/products";
}

export function parseSort(value: string | undefined): CatalogSort {
  return value === "price_asc" || value === "price_desc" ? value : "newest";
}
