"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { SlidersHorizontal, X } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { SORT_OPTIONS, buildCatalogHref, type CatalogParams, type CatalogSort } from "@/lib/catalog";
import { cn } from "@/lib/utils";
import type { Category } from "@/types/api";

interface FilterProps {
  categories: Category[];
  current: CatalogParams;
}

function CategoryLinks({ categories, current, onNavigate }: FilterProps & { onNavigate?: () => void }) {
  const items = [
    { slug: undefined, name: "Semua produk" },
    ...categories.map((category) => ({ slug: category.slug, name: category.name })),
  ];

  return (
    <ul className="space-y-1">
      {items.map((item) => {
        const active = (current.category ?? undefined) === item.slug && !current.featured;
        return (
          <li key={item.slug ?? "all"}>
            <Link
              href={buildCatalogHref({ ...current, category: item.slug, featured: false, page: 1 })}
              onClick={onNavigate}
              className={cn(
                "block py-1.5 text-[15px] transition-colors",
                active
                  ? "font-medium text-foreground underline underline-offset-[6px]"
                  : "text-muted-foreground hover:text-foreground",
              )}
              aria-current={active ? "page" : undefined}
            >
              {item.name}
            </Link>
          </li>
        );
      })}
      <li>
        <Link
          href={buildCatalogHref({ ...current, category: undefined, featured: true, page: 1 })}
          onClick={onNavigate}
          className={cn(
            "block py-1.5 text-[15px] transition-colors",
            current.featured
              ? "font-medium text-foreground underline underline-offset-[6px]"
              : "text-muted-foreground hover:text-foreground",
          )}
        >
          Pilihan toko
        </Link>
      </li>
    </ul>
  );
}

/** Daftar kategori di sisi kiri (desktop). */
export function CatalogSidebar(props: FilterProps) {
  return (
    <aside className="hidden lg:block">
      <div className="sticky top-36">
        <CategoryLinks {...props} />
      </div>
    </aside>
  );
}

function SortSelect({ current }: { current: CatalogParams }) {
  const router = useRouter();
  return (
    <Select
      value={current.sort ?? "newest"}
      onValueChange={(value) => router.push(buildCatalogHref({ ...current, sort: value as CatalogSort, page: 1 }))}
    >
      <SelectTrigger className="h-10 w-auto gap-2 border-none bg-transparent px-0 text-sm shadow-none" aria-label="Urutkan">
        <span className="text-muted-foreground">Urutkan:</span>
        <SelectValue />
      </SelectTrigger>
      <SelectContent align="end">
        {SORT_OPTIONS.map((option) => (
          <SelectItem key={option.value} value={option.value}>
            {option.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

/** Toolbar atas: tombol filter (HP), urutkan, dan chip pencarian aktif. */
export function CatalogToolbar(props: FilterProps) {
  const [open, setOpen] = useState(false);
  const { current } = props;

  return (
    <div className="flex flex-wrap items-center gap-4">
      {current.search && (
        <Link
          href={buildCatalogHref({ ...current, search: undefined, page: 1 })}
          className="inline-flex h-9 items-center gap-1.5 border px-3 text-sm hover:border-foreground"
          aria-label={`Hapus pencarian ${current.search}`}
        >
          “{current.search}” <X className="size-4" />
        </Link>
      )}
      <Button variant="ghost" className="h-10 px-2 text-sm lg:hidden" onClick={() => setOpen(true)}>
        <SlidersHorizontal /> Kategori
      </Button>
      <SortSelect current={current} />

      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent side="left" className="w-full max-w-xs p-6">
          <SheetHeader className="p-0">
            <SheetTitle className="text-lg">Kategori</SheetTitle>
            <SheetDescription className="sr-only">Pilih kategori produk</SheetDescription>
          </SheetHeader>
          <CategoryLinks {...props} onNavigate={() => setOpen(false)} />
        </SheetContent>
      </Sheet>
    </div>
  );
}
