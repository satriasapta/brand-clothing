"use client";

import Form from "next/form";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, Search, ShoppingBag, User } from "lucide-react";
import { useState } from "react";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { siteConfig } from "@/config/site";
import { useCustomer } from "@/lib/account";
import { buildCatalogHref } from "@/lib/catalog";
import { cn } from "@/lib/utils";
import { selectCartCount, useCartHydrated, useCartStore } from "@/store/cart-store";
import type { Category } from "@/types/api";

const MAX_NAV_CATEGORIES = 4;

const HELP_LINKS = [
  { href: "/orders/lookup", label: "Cek pesanan" },
  { href: "/contact", label: "Bantuan" },
];

/** Bar tipis di atas header; ikut tergulung (hanya header utama yang menempel). */
export function AnnouncementBar() {
  return (
    <div className="bg-foreground text-background">
      <div className="container-shop flex h-8 items-center justify-center gap-6 text-xs sm:justify-between">
        <p className="truncate">{siteConfig.announcement}</p>
        <nav aria-label="Bantuan" className="hidden shrink-0 items-center gap-5 sm:flex">
          {HELP_LINKS.map((link) => (
            <Link key={link.href} href={link.href} className="opacity-80 hover:opacity-100">
              {link.label}
            </Link>
          ))}
        </nav>
      </div>
    </div>
  );
}

function SearchForm({ onSubmit }: { onSubmit?: () => void }) {
  return (
    <Form action="/products" onSubmit={onSubmit} role="search" className="flex items-end gap-4 border-b border-foreground">
      <input
        type="search"
        name="search"
        placeholder="Cari kaos, kemeja, warna…"
        aria-label="Cari produk"
        autoFocus
        maxLength={100}
        className="h-12 min-w-0 flex-1 bg-transparent text-xl outline-none placeholder:text-muted-foreground sm:h-14 sm:text-2xl"
      />
      <button type="submit" className="h-12 shrink-0 text-sm font-medium sm:h-14">
        Cari
      </button>
    </Form>
  );
}

function useCartCount(): number {
  const hydrated = useCartHydrated();
  const count = useCartStore(selectCartCount);
  return hydrated ? count : 0;
}

const iconButton = "inline-flex size-10 items-center justify-center lg:hidden";
const textLink = "hidden text-sm hover:underline hover:underline-offset-[5px] lg:inline";

export function Header({ categories }: { categories: Category[] }) {
  const pathname = usePathname();
  const { customer } = useCustomer();
  const cartCount = useCartCount();
  const [menuOpen, setMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);

  const navLinks = [
    { href: buildCatalogHref({}), label: "Semua produk" },
    ...categories.slice(0, MAX_NAV_CATEGORIES).map((category) => ({
      href: buildCatalogHref({ category: category.slug }),
      label: category.name,
    })),
    { href: buildCatalogHref({ featured: true }), label: "Pilihan toko" },
  ];

  const accountHref = customer ? "/account" : "/login";
  const accountLabel = customer ? customer.name.split(" ")[0] : "Masuk";
  const cartLabel = cartCount > 0 ? `Keranjang, ${cartCount} barang` : "Keranjang";

  return (
    <header className="sticky top-0 z-40 border-b bg-background">
      <div className="container-shop grid h-14 grid-cols-[1fr_auto_1fr] items-center gap-4 lg:flex lg:h-16 lg:gap-10">
        {/* HP: tombol menu di kiri */}
        <div className="flex lg:hidden">
          <button type="button" className={cn(iconButton, "-ml-2")} aria-label="Buka menu" onClick={() => setMenuOpen(true)}>
            <Menu className="size-[22px]" strokeWidth={1.5} />
          </button>
        </div>

        <Link href="/" className="wordmark text-lg lg:text-xl" aria-label={`${siteConfig.name} — Beranda`}>
          {siteConfig.name}
        </Link>

        <nav aria-label="Kategori" className="hidden items-center gap-7 lg:flex">
          {navLinks.map((link) => (
            <Link key={link.href} href={link.href} className="text-sm hover:underline hover:underline-offset-[5px]">
              {link.label}
            </Link>
          ))}
        </nav>

        <div className="flex items-center justify-end lg:ml-auto lg:gap-7">
          <button type="button" className={textLink} onClick={() => setSearchOpen(true)}>
            Cari
          </button>
          <button type="button" className={iconButton} aria-label="Cari produk" onClick={() => setSearchOpen(true)}>
            <Search className="size-[22px]" strokeWidth={1.5} />
          </button>

          <Link href={accountHref} className={textLink} aria-current={pathname.startsWith("/account") ? "page" : undefined}>
            {accountLabel}
          </Link>
          <Link href={accountHref} className={cn(iconButton, "max-sm:hidden")} aria-label={customer ? "Akun saya" : "Masuk"}>
            <User className="size-[22px]" strokeWidth={1.5} />
          </Link>

          <Link href="/cart" className={textLink} aria-label={cartLabel}>
            Keranjang <span className="tabular-nums">({cartCount})</span>
          </Link>
          <Link href="/cart" className={cn(iconButton, "relative -mr-2")} aria-label={cartLabel}>
            <ShoppingBag className="size-[22px]" strokeWidth={1.5} />
            {cartCount > 0 && (
              <span className="absolute top-1 right-0.5 flex h-4 min-w-4 items-center justify-center bg-foreground px-1 text-[10px] font-semibold text-background tabular-nums">
                {cartCount > 99 ? "99+" : cartCount}
              </span>
            )}
          </Link>
        </div>
      </div>

      <Sheet open={menuOpen} onOpenChange={setMenuOpen}>
        <SheetContent side="left" className="w-full max-w-sm gap-0 overflow-y-auto p-0">
          <SheetHeader className="border-b px-5 py-4">
            <SheetTitle className="wordmark text-lg">{siteConfig.name}</SheetTitle>
            <SheetDescription className="sr-only">Navigasi toko</SheetDescription>
          </SheetHeader>
          <nav className="flex flex-col px-5 pt-3" aria-label="Menu utama">
            {navLinks.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                onClick={() => setMenuOpen(false)}
                className="border-b py-4 text-xl font-medium tracking-tight"
              >
                {link.label}
              </Link>
            ))}
          </nav>
          <div className="flex flex-col px-5 pt-6 pb-8 text-[15px]">
            <Link href={accountHref} onClick={() => setMenuOpen(false)} className="py-2">
              {customer ? `Akun saya (${accountLabel})` : "Masuk / Buat akun"}
            </Link>
            {HELP_LINKS.map((link) => (
              <Link key={link.href} href={link.href} onClick={() => setMenuOpen(false)} className="py-2">
                {link.label}
              </Link>
            ))}
            <Link href="/return-policy" onClick={() => setMenuOpen(false)} className="py-2">
              Kebijakan pengembalian
            </Link>
            <Link href="/about" onClick={() => setMenuOpen(false)} className="py-2">
              Tentang kami
            </Link>
          </div>
        </SheetContent>
      </Sheet>

      <Sheet open={searchOpen} onOpenChange={setSearchOpen}>
        <SheetContent side="top" className="gap-0 p-0">
          <SheetHeader className="sr-only">
            <SheetTitle>Cari produk</SheetTitle>
            <SheetDescription>Ketik nama produk lalu tekan enter</SheetDescription>
          </SheetHeader>
          <div className="container-shop pt-12 pb-10 sm:pt-14 sm:pb-12">
            <SearchForm onSubmit={() => setSearchOpen(false)} />
          </div>
        </SheetContent>
      </Sheet>
    </header>
  );
}
