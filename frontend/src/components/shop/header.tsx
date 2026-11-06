"use client";

import Form from "next/form";
import Link from "next/link";
import { Menu, Search, ShoppingBag } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { siteConfig } from "@/config/site";
import { buildCatalogHref } from "@/lib/catalog";
import { cn } from "@/lib/utils";
import { selectCartCount, useCartHydrated, useCartStore } from "@/store/cart-store";
import type { Category } from "@/types/api";

const MAX_NAV_CATEGORIES = 4;

function SearchForm({ className, autoFocus, onSubmit }: { className?: string; autoFocus?: boolean; onSubmit?: () => void }) {
  return (
    <Form action="/products" className={cn("relative", className)} onSubmit={onSubmit} role="search">
      <Search className="pointer-events-none absolute top-1/2 left-3 size-5 -translate-y-1/2" aria-hidden />
      <input
        type="search"
        name="search"
        placeholder="Cari produk"
        aria-label="Cari produk"
        autoFocus={autoFocus}
        maxLength={100}
        className="h-10 w-full rounded-full bg-surface pr-4 pl-11 text-[15px] outline-none placeholder:text-muted-foreground hover:bg-[#e5e5e5] focus:bg-[#e5e5e5]"
      />
    </Form>
  );
}

function CartLink() {
  const hydrated = useCartHydrated();
  const count = useCartStore(selectCartCount);
  const visibleCount = hydrated ? count : 0;

  return (
    <Link
      href="/cart"
      aria-label={visibleCount > 0 ? `Keranjang, ${visibleCount} barang` : "Keranjang"}
      className="relative inline-flex size-10 items-center justify-center rounded-full hover:bg-surface"
    >
      <ShoppingBag className="size-6" strokeWidth={1.6} />
      {visibleCount > 0 && (
        <span className="absolute inset-0 flex items-center justify-center pt-1.5 text-[10px] font-semibold">
          {visibleCount > 99 ? "99+" : visibleCount}
        </span>
      )}
    </Link>
  );
}

export function Header({ categories }: { categories: Category[] }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);

  const navLinks = [
    { href: buildCatalogHref({}), label: "Semua Produk" },
    ...categories.slice(0, MAX_NAV_CATEGORIES).map((category) => ({
      href: buildCatalogHref({ category: category.slug }),
      label: category.name,
    })),
    { href: buildCatalogHref({ featured: true }), label: "Unggulan" },
  ];

  const helpLinks = [
    { href: "/orders/lookup", label: "Cek Pesanan" },
    { href: "/contact", label: "Bantuan" },
    { href: "/about", label: "Tentang Kami" },
  ];

  return (
    <header className="sticky top-0 z-40 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/85">
      <div className="hidden bg-surface sm:block">
        <div className="container-shop flex h-9 items-center justify-between gap-4 text-xs">
          <p className="truncate text-muted-foreground">{siteConfig.announcement}</p>
          <nav aria-label="Bantuan" className="flex shrink-0 items-center font-medium">
            {helpLinks.map((link, index) => (
              <span key={link.href} className="flex items-center">
                {index > 0 && <span className="mx-3 h-3 w-px bg-foreground/30" aria-hidden />}
                <Link href={link.href} className="hover:text-muted-foreground">
                  {link.label}
                </Link>
              </span>
            ))}
          </nav>
        </div>
      </div>

      <div className="border-b border-border/70">
        <div className="container-shop flex h-16 items-center gap-6">
          <Link href="/" className="font-display text-[26px] leading-none uppercase tracking-tight" aria-label={`${siteConfig.name} — Beranda`}>
            {siteConfig.name}
          </Link>

          <nav aria-label="Kategori" className="mx-auto hidden items-center gap-7 lg:flex">
            {navLinks.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className="border-b-2 border-transparent py-5 text-[15px] font-medium transition-colors hover:border-foreground"
              >
                {link.label}
              </Link>
            ))}
          </nav>

          <div className="ml-auto flex items-center gap-1 lg:ml-0">
            <SearchForm className="mr-2 hidden w-44 md:block xl:w-52" />
            <Button
              variant="ghost"
              size="icon-lg"
              className="md:hidden"
              aria-label="Cari produk"
              onClick={() => setSearchOpen(true)}
            >
              <Search className="size-6" strokeWidth={1.6} />
            </Button>
            <CartLink />
            <Button
              variant="ghost"
              size="icon-lg"
              className="lg:hidden"
              aria-label="Buka menu"
              onClick={() => setMenuOpen(true)}
            >
              <Menu className="size-6" strokeWidth={1.6} />
            </Button>
          </div>
        </div>
      </div>

      <Sheet open={menuOpen} onOpenChange={setMenuOpen}>
        <SheetContent side="right" className="w-full max-w-sm gap-0 p-0">
          <SheetHeader className="px-6 pt-6">
            <SheetTitle className="font-display text-2xl uppercase">{siteConfig.name}</SheetTitle>
            <SheetDescription className="sr-only">Navigasi toko</SheetDescription>
          </SheetHeader>
          <nav className="flex flex-col px-6 pt-6" aria-label="Menu utama">
            {navLinks.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                onClick={() => setMenuOpen(false)}
                className="py-2.5 text-2xl font-medium"
              >
                {link.label}
              </Link>
            ))}
          </nav>
          <div className="mt-8 flex flex-col gap-1 border-t px-6 pt-6">
            {helpLinks.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                onClick={() => setMenuOpen(false)}
                className="py-2 font-medium text-muted-foreground hover:text-foreground"
              >
                {link.label}
              </Link>
            ))}
            <Link
              href="/return-policy"
              onClick={() => setMenuOpen(false)}
              className="py-2 font-medium text-muted-foreground hover:text-foreground"
            >
              Kebijakan Pengembalian
            </Link>
          </div>
          <div className="mt-auto px-6 pb-8">
            <Button asChild size="lg" className="w-full">
              <Link href="/cart" onClick={() => setMenuOpen(false)}>
                <ShoppingBag /> Keranjang
              </Link>
            </Button>
          </div>
        </SheetContent>
      </Sheet>

      <Sheet open={searchOpen} onOpenChange={setSearchOpen}>
        <SheetContent side="top" className="px-4 pt-6 pb-8">
          <SheetHeader className="p-0 pr-10">
            <SheetTitle>Cari Produk</SheetTitle>
            <SheetDescription className="sr-only">Ketik nama produk lalu tekan enter</SheetDescription>
          </SheetHeader>
          <SearchForm autoFocus onSubmit={() => setSearchOpen(false)} />
        </SheetContent>
      </Sheet>
    </header>
  );
}
