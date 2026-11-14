"use client";

import Form from "next/form";
import Link from "next/link";
import { ChevronRight, Menu, Search, ShoppingBag, User, X } from "lucide-react";
import { useEffect, useRef, useState, type RefObject } from "react";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { siteConfig } from "@/config/site";
import { useCustomer } from "@/lib/account";
import { buildCatalogHref } from "@/lib/catalog";
import { cn } from "@/lib/utils";
import { selectCartCount, useCartHydrated, useCartStore } from "@/store/cart-store";
import type { Category } from "@/types/api";

const HELP_LINKS = [
  { href: "/orders/lookup", label: "Cek pesanan" },
  { href: "/contact", label: "Bantuan" },
];

const MENU_INFO_LINKS = [
  ...HELP_LINKS,
  { href: "/return-policy", label: "Kebijakan pengembalian" },
  { href: "/about", label: "Tentang kami" },
];

/** Bar tipis di atas header; ikut tergulung (hanya header utama yang menempel). */
export function AnnouncementBar() {
  return (
    <div className="bg-surface">
      <div className="container-shop flex min-h-9 items-center justify-center gap-6 py-1.5 text-xs sm:justify-between">
        <p className="text-center font-medium sm:text-left">{siteConfig.announcement}</p>
        <nav aria-label="Bantuan" className="hidden shrink-0 items-center gap-5 sm:flex">
          {HELP_LINKS.map((link) => (
            <Link key={link.href} href={link.href} className="text-foreground/75 hover:text-foreground">
              {link.label}
            </Link>
          ))}
        </nav>
      </div>
    </div>
  );
}

function useCartCount(): number {
  const hydrated = useCartHydrated();
  const count = useCartStore(selectCartCount);
  return hydrated ? count : 0;
}

/**
 * Header sembunyi saat halaman digulir ke bawah dan muncul lagi saat digulir ke atas, supaya layar
 * HP lega untuk produk. Statusnya juga ditulis ke <html data-header-hidden> agar bar yang menempel
 * di bawah header (lihat .sticky-under-header) ikut bergeser.
 */
function useHideOnScroll(headerRef: RefObject<HTMLElement | null>): boolean {
  const [hidden, setHidden] = useState(false);

  useEffect(() => {
    const header = headerRef.current;
    let lastY = window.scrollY;
    let frame = 0;

    // Pengguna keyboard yang sedang berada di header tidak boleh kehilangan fokusnya.
    const hasKeyboardFocus = () => {
      const active = document.activeElement;
      return Boolean(active && header?.contains(active) && active.matches(":focus-visible"));
    };

    const onScroll = () => {
      if (frame) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        const y = window.scrollY;
        const delta = y - lastY;
        if (y < 96) {
          setHidden(false);
          lastY = y;
        } else if (Math.abs(delta) > 10) {
          setHidden(delta > 0 && !hasKeyboardFocus());
          lastY = y;
        }
      });
    };
    const onFocusIn = () => {
      if (hasKeyboardFocus()) setHidden(false);
    };

    window.addEventListener("scroll", onScroll, { passive: true });
    header?.addEventListener("focusin", onFocusIn);
    return () => {
      window.removeEventListener("scroll", onScroll);
      header?.removeEventListener("focusin", onFocusIn);
      cancelAnimationFrame(frame);
    };
  }, [headerRef]);

  useEffect(() => {
    const root = document.documentElement;
    root.dataset.headerHidden = hidden ? "true" : "false";
    return () => {
      delete root.dataset.headerHidden;
    };
  }, [hidden]);

  return hidden;
}

// Target sentuh 44px untuk semua ikon header.
const iconButton =
  "inline-flex size-11 shrink-0 items-center justify-center rounded-full transition-colors hover:bg-surface";

/** Kategori ke-3 dst. baru tampil di layar yang lebih lebar agar navigasi tidak pernah meluap. */
function navVisibility(index: number): string {
  if (index < 3) return "";
  if (index < 5) return "max-xl:hidden";
  return "max-2xl:hidden";
}

export function Header({ categories }: { categories: Category[] }) {
  const { customer } = useCustomer();
  const cartCount = useCartCount();
  const headerRef = useRef<HTMLElement>(null);
  const hidden = useHideOnScroll(headerRef);
  const [menuOpen, setMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);

  const navLinks = [
    { href: buildCatalogHref({}), label: "Semua produk" },
    ...categories.map((category) => ({
      href: buildCatalogHref({ category: category.slug }),
      label: category.name,
    })),
    { href: buildCatalogHref({ featured: true }), label: "Pilihan toko" },
  ];

  const firstName = customer?.name.split(" ")[0];
  const accountHref = customer ? "/account" : "/login";
  const accountLabel = customer ? `Akun saya (${firstName})` : "Masuk";
  const cartLabel = cartCount > 0 ? `Keranjang, ${cartCount} barang` : "Keranjang";
  const closeMenu = () => setMenuOpen(false);
  const closeSearch = () => setSearchOpen(false);

  return (
    <header
      ref={headerRef}
      data-hidden={hidden}
      className="sticky top-0 z-40 border-b bg-background transition-transform duration-300 ease-smooth data-[hidden=true]:-translate-y-full"
    >
      <div className="container-shop flex h-14 items-center gap-1 lg:h-16 lg:gap-6">
        <Link
          href="/"
          className="wordmark mr-auto min-w-0 truncate py-2 text-lg lg:mr-0 lg:shrink-0 lg:text-xl"
          aria-label={`${siteConfig.name} — Beranda`}
        >
          {siteConfig.name}
        </Link>

        <nav aria-label="Kategori" className="hidden min-w-0 flex-1 items-center justify-center lg:flex">
          {navLinks.slice(0, 7).map((link, index) => (
            <Link
              key={link.href}
              href={link.href}
              className={cn(
                "inline-flex h-10 items-center rounded-full px-3.5 text-[15px] font-medium whitespace-nowrap transition-colors hover:bg-surface",
                navVisibility(index),
              )}
            >
              {link.label}
            </Link>
          ))}
        </nav>

        <div className="flex shrink-0 items-center lg:gap-1">
          <button
            type="button"
            onClick={() => setSearchOpen(true)}
            className="hidden h-10 w-36 items-center gap-2 rounded-full bg-surface px-4 text-sm text-muted-foreground transition-colors hover:bg-border lg:inline-flex xl:w-48"
          >
            <Search className="size-[18px] shrink-0" strokeWidth={1.75} aria-hidden />
            Cari produk
          </button>
          <button
            type="button"
            className={cn(iconButton, "lg:hidden")}
            aria-label="Cari produk"
            onClick={() => setSearchOpen(true)}
          >
            <Search className="size-[22px]" strokeWidth={1.6} aria-hidden />
          </button>

          <Link href={accountHref} className={cn(iconButton, "max-sm:hidden")} aria-label={accountLabel}>
            <User className="size-[22px]" strokeWidth={1.6} aria-hidden />
          </Link>

          <Link href="/cart" className={cn(iconButton, "relative")} aria-label={cartLabel}>
            <ShoppingBag className="size-[22px]" strokeWidth={1.6} aria-hidden />
            {cartCount > 0 && (
              <span
                className="absolute top-1 right-0.5 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-foreground px-1 text-[11px] leading-none font-semibold text-background tabular-nums"
                aria-hidden
              >
                {cartCount > 99 ? "99+" : cartCount}
              </span>
            )}
          </Link>

          <button
            type="button"
            className={cn(iconButton, "-mr-2.5 lg:hidden")}
            aria-label="Buka menu"
            aria-haspopup="dialog"
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen(true)}
          >
            <Menu className="size-[22px]" strokeWidth={1.6} aria-hidden />
          </button>
        </div>
      </div>

      {/* Perubahan isi keranjang dibacakan pembaca layar tanpa memindahkan fokus. */}
      <p className="sr-only" role="status" aria-live="polite">
        {cartCount > 0 ? `${cartCount} barang di keranjang` : ""}
      </p>

      {/* Menu HP: muncul dari kanan, di sisi tombol menu. */}
      <Sheet open={menuOpen} onOpenChange={setMenuOpen}>
        <SheetContent
          side="right"
          showCloseButton={false}
          className="gap-0 overflow-y-auto p-0 data-[side=right]:w-[88%] data-[side=right]:max-w-sm"
        >
          <SheetHeader className="flex-row items-center justify-between gap-4 border-b py-1.5 pr-2.5 pl-5">
            <SheetTitle className="wordmark min-w-0 truncate text-lg">{siteConfig.name}</SheetTitle>
            <SheetDescription className="sr-only">Navigasi toko</SheetDescription>
            <SheetClose asChild>
              <button type="button" className={iconButton} aria-label="Tutup menu">
                <X className="size-[22px]" strokeWidth={1.6} aria-hidden />
              </button>
            </SheetClose>
          </SheetHeader>

          <nav className="flex flex-col px-5 pt-2" aria-label="Menu utama">
            {navLinks.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                onClick={closeMenu}
                className="flex min-h-14 items-center justify-between gap-4 text-2xl font-semibold tracking-tight"
              >
                {link.label}
                <ChevronRight className="size-5 shrink-0 text-muted-foreground" aria-hidden />
              </Link>
            ))}
          </nav>

          <nav className="mx-5 mt-4 flex flex-col border-t pt-3" aria-label="Bantuan dan informasi">
            {MENU_INFO_LINKS.map((link) => (
              <Link key={link.href} href={link.href} onClick={closeMenu} className="flex min-h-11 items-center text-base">
                {link.label}
              </Link>
            ))}
          </nav>

          <div className="mt-auto px-5 pt-6 pb-[calc(1.5rem+env(safe-area-inset-bottom))]">
            {customer ? (
              <Button asChild variant="outline" size="lg" className="w-full">
                <Link href="/account" onClick={closeMenu}>
                  {accountLabel}
                </Link>
              </Button>
            ) : (
              <div className="grid grid-cols-2 gap-3">
                <Button asChild size="lg">
                  <Link href="/register" onClick={closeMenu}>
                    Buat akun
                  </Link>
                </Button>
                <Button asChild variant="outline" size="lg">
                  <Link href="/login" onClick={closeMenu}>
                    Masuk
                  </Link>
                </Button>
              </div>
            )}
          </div>
        </SheetContent>
      </Sheet>

      {/* Pencarian: kolom besar di atas layar + jalan pintas kategori. */}
      <Sheet open={searchOpen} onOpenChange={setSearchOpen}>
        <SheetContent side="top" showCloseButton={false} className="gap-0 p-0">
          <SheetHeader className="sr-only">
            <SheetTitle>Cari produk</SheetTitle>
            <SheetDescription>Ketik nama produk lalu tekan enter</SheetDescription>
          </SheetHeader>
          <div className="container-shop pt-3 pb-7 sm:pt-5 sm:pb-9">
            <div className="flex items-center gap-1">
              <Form
                action="/products"
                onSubmit={closeSearch}
                role="search"
                className="flex h-12 min-w-0 flex-1 items-center gap-3 rounded-full bg-surface px-5 focus-within:ring-2 focus-within:ring-foreground"
              >
                <Search className="size-5 shrink-0 text-muted-foreground" strokeWidth={1.75} aria-hidden />
                <input
                  type="search"
                  name="search"
                  placeholder="Cari kaos, kemeja, warna…"
                  aria-label="Cari produk"
                  autoFocus
                  maxLength={100}
                  enterKeyHint="search"
                  className="h-full min-w-0 flex-1 bg-transparent text-base outline-none placeholder:text-muted-foreground"
                />
              </Form>
              <SheetClose asChild>
                <button
                  type="button"
                  className="-mr-2 inline-flex h-11 shrink-0 items-center rounded-full px-3 text-[15px] font-medium hover:bg-surface"
                >
                  Batal
                </button>
              </SheetClose>
            </div>

            {categories.length > 0 && (
              <div className="mt-6">
                <p className="label-caps">Kategori</p>
                <ul className="mt-3 flex flex-wrap gap-2">
                  {categories.map((category) => (
                    <li key={category.id}>
                      <Link
                        href={buildCatalogHref({ category: category.slug })}
                        onClick={closeSearch}
                        className="inline-flex h-11 items-center rounded-full border px-4 text-sm font-medium transition-colors hover:border-foreground"
                      >
                        {category.name}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </SheetContent>
      </Sheet>
    </header>
  );
}
