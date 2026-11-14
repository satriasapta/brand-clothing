"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { X } from "lucide-react";
import { useEffect, useRef } from "react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { SORT_OPTIONS, buildCatalogHref, type CatalogParams, type CatalogSort } from "@/lib/catalog";
import { cn } from "@/lib/utils";
import type { Category } from "@/types/api";

interface FilterProps {
  categories: Category[];
  current: CatalogParams;
}

interface FilterItem {
  key: string;
  /** Nama pendek untuk tombol kecil di HP. */
  short: string;
  name: string;
  href: string;
  active: boolean;
}

function filterItems({ categories, current }: FilterProps): FilterItem[] {
  return [
    {
      key: "all",
      short: "Semua",
      name: "Semua produk",
      href: buildCatalogHref({ ...current, category: undefined, featured: false, page: 1 }),
      active: !current.category && !current.featured,
    },
    ...categories.map((category) => ({
      key: category.slug,
      short: category.name,
      name: category.name,
      href: buildCatalogHref({ ...current, category: category.slug, featured: false, page: 1 }),
      active: current.category === category.slug && !current.featured,
    })),
    {
      key: "featured",
      short: "Pilihan toko",
      name: "Pilihan toko",
      href: buildCatalogHref({ ...current, category: undefined, featured: true, page: 1 }),
      active: Boolean(current.featured),
    },
  ];
}

const chip =
  "relative inline-flex h-10 items-center gap-1.5 rounded-full border px-4 text-sm font-medium whitespace-nowrap transition-colors after:absolute after:inset-x-0 after:-inset-y-1";

/** Pencarian aktif sebagai tombol kecil yang bisa dihapus. */
export function SearchChip({ current }: { current: CatalogParams }) {
  if (!current.search) return null;
  return (
    <Link
      href={buildCatalogHref({ ...current, search: undefined, page: 1 })}
      className={cn(chip, "border-foreground")}
      aria-label={`Hapus pencarian ${current.search}`}
    >
      <span className="max-w-40 truncate">“{current.search}”</span>
      <X className="size-4 shrink-0" aria-hidden />
    </Link>
  );
}

/** Daftar kategori di sisi kiri (desktop). Ikut menempel di bawah header + toolbar. */
export function CatalogSidebar(props: FilterProps) {
  return (
    <aside className="hidden lg:block">
      <nav
        aria-label="Kategori"
        className="sticky transition-[top] duration-300 ease-smooth"
        style={{ top: "calc(var(--header-offset) + 5rem)" }}
      >
        <ul>
          {filterItems(props).map((item) => (
            <li key={item.key}>
              <Link
                href={item.href}
                aria-current={item.active ? "page" : undefined}
                className={cn(
                  "flex min-h-10 items-center text-base transition-colors",
                  item.active ? "font-semibold" : "text-foreground/70 hover:text-foreground",
                )}
              >
                {item.name}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </aside>
  );
}

/** HP & tablet: kategori sebagai tombol kecil yang digeser — pindah kategori cukup satu ketukan. */
export function CatalogChips(props: FilterProps) {
  const items = filterItems(props);
  const listRef = useRef<HTMLUListElement>(null);
  const activeKey = items.find((item) => item.active)?.key;

  // Kategori aktif selalu digeser ke tengah agar terlihat, juga setelah halaman dimuat ulang.
  useEffect(() => {
    const list = listRef.current;
    const active = list?.querySelector<HTMLElement>('[aria-current="page"]');
    if (!list || !active) return;
    list.scrollLeft = active.offsetLeft - (list.clientWidth - active.offsetWidth) / 2;
  }, [activeKey]);

  return (
    <nav aria-label="Kategori" className="relative min-w-0 flex-1 lg:hidden">
      <ul ref={listRef} className="scrollbar-none relative flex gap-2 overflow-x-auto py-1 pr-8">
        {props.current.search && (
          <li className="shrink-0">
            <SearchChip current={props.current} />
          </li>
        )}
        {items.map((item) => (
          <li key={item.key} className="shrink-0">
            <Link
              href={item.href}
              aria-current={item.active ? "page" : undefined}
              className={cn(
                chip,
                item.active ? "border-foreground bg-foreground text-background" : "hover:border-foreground",
              )}
            >
              {item.short}
            </Link>
          </li>
        ))}
      </ul>
      {/* Pudar di tepi kanan: tanda masih ada kategori lain bila digeser. */}
      <span
        className="pointer-events-none absolute inset-y-0 right-0 w-8 bg-linear-to-l from-background to-transparent"
        aria-hidden
      />
    </nav>
  );
}

export function SortSelect({ current }: { current: CatalogParams }) {
  const router = useRouter();
  return (
    <Select
      value={current.sort ?? "newest"}
      onValueChange={(value) => router.push(buildCatalogHref({ ...current, sort: value as CatalogSort, page: 1 }))}
    >
      <SelectTrigger
        aria-label="Urutkan"
        className="shrink-0 gap-1.5 rounded-full border-border px-4 text-sm font-medium shadow-none data-[size=default]:h-10"
      >
        <span className="font-normal text-muted-foreground max-sm:hidden">Urutkan:</span>
        <SelectValue />
      </SelectTrigger>
      <SelectContent align="end">
        {SORT_OPTIONS.map((option) => (
          <SelectItem key={option.value} value={option.value} className="min-h-10">
            {option.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
