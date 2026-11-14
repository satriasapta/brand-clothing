"use client";

import { Minus, Plus } from "lucide-react";
import { useMemo, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { siteConfig, whatsappUrl } from "@/config/site";
import { formatPriceRange, formatRupiah } from "@/lib/format";
import { cn } from "@/lib/utils";
import { MAX_ITEM_QUANTITY, useCartHydrated, useCartStore } from "@/store/cart-store";
import type { ProductDetail } from "@/types/api";
import { AddToCartButton } from "./add-to-cart-button";
import { StickyActionBar } from "./sticky-action-bar";

type OptionState = "available" | "soldout" | "missing";

const LOW_STOCK_THRESHOLD = 5;

// Contoh warna kecil di tombol warna. Nama warna yang tidak dikenal tetap tampil sebagai teks saja.
const SWATCHES: Record<string, string> = {
  hitam: "#1b1b1d",
  putih: "#ffffff",
  "broken white": "#f3efe6",
  abu: "#9a9a9e",
  "abu-abu": "#9a9a9e",
  "abu muda": "#c9c9cc",
  "abu tua": "#5a5a5e",
  navy: "#1f2b4d",
  biru: "#2f5fb3",
  "biru muda": "#a9c4e2",
  "biru tua": "#1f2b4d",
  "biru dongker": "#1f2b4d",
  merah: "#c0272d",
  maroon: "#6b1e2b",
  marun: "#6b1e2b",
  hijau: "#2f7d4f",
  "hijau army": "#4b5320",
  army: "#4b5320",
  olive: "#5c6247",
  sage: "#9caf88",
  krem: "#e3d7bf",
  cream: "#e3d7bf",
  beige: "#d9c7a8",
  khaki: "#b9a57d",
  coklat: "#6f4e37",
  cokelat: "#6f4e37",
  mocca: "#8b6b4f",
  kuning: "#f0c93a",
  mustard: "#c9982a",
  oranye: "#e8742c",
  orange: "#e8742c",
  pink: "#f1a7b8",
  ungu: "#6d4a9c",
  lilac: "#c3b1e1",
  tosca: "#2aa198",
};

const optionBase = "border text-[15px] transition-colors";
const optionIdle = "border-border hover:border-foreground";
const optionActive = "border-foreground bg-foreground text-background";

export function VariantSelector({ product }: { product: ProductDetail }) {
  const [size, setSize] = useState<string | null>(product.sizes.length === 1 ? product.sizes[0] : null);
  const [color, setColor] = useState<string | null>(product.colors.length === 1 ? product.colors[0] : null);
  const [quantity, setQuantity] = useState(1);
  const [showSelectionError, setShowSelectionError] = useState(false);
  const optionsRef = useRef<HTMLDivElement>(null);
  const actionsRef = useRef<HTMLDivElement>(null);

  const hydrated = useCartHydrated();
  const cartItems = useCartStore((state) => state.items);

  const findVariant = (s: string | null, c: string | null) =>
    s && c ? product.variants.find((variant) => variant.size === s && variant.color === c) : undefined;
  const selected = findVariant(size, color);
  const allSoldOut = product.variants.every((variant) => variant.stock <= 0);

  const sizeState = (value: string): OptionState => {
    const variants = product.variants.filter((variant) => variant.size === value);
    if (variants.length === 0) return "missing";
    return variants.some((variant) => variant.stock > 0) ? "available" : "soldout";
  };

  const colorState = (value: string): OptionState => {
    const candidates = product.variants.filter(
      (variant) => variant.color === value && (size === null || variant.size === size),
    );
    if (candidates.length === 0) return "missing";
    return candidates.some((variant) => variant.stock > 0) ? "available" : "soldout";
  };

  const inCart = useMemo(() => {
    if (!hydrated || !selected) return 0;
    return cartItems.find((item) => item.variantId === selected.id)?.quantity ?? 0;
  }, [hydrated, cartItems, selected]);

  const maxQuantity = selected ? Math.max(0, Math.min(selected.stock, MAX_ITEM_QUANTITY) - inCart) : MAX_ITEM_QUANTITY;
  const effectiveQuantity = Math.max(1, Math.min(quantity, Math.max(1, maxQuantity)));

  function selectSize(value: string) {
    setSize(value);
    setQuantity(1);
    setShowSelectionError(false);
    // Reset warna jika kombinasinya tidak ada untuk ukuran baru.
    if (color && !product.variants.some((variant) => variant.size === value && variant.color === color)) {
      setColor(product.colors.length === 1 ? product.colors[0] : null);
    }
  }

  function selectColor(value: string) {
    setColor(value);
    setQuantity(1);
    setShowSelectionError(false);
  }

  /** Belum memilih ukuran/warna: tandai pilihannya dan bawa ke layar (dipakai juga oleh bar bawah). */
  function requireSelection() {
    setShowSelectionError(true);
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    optionsRef.current?.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "start" });
  }

  const missingLabel = !size && !color ? "ukuran dan warna" : !size ? "ukuran" : "warna";
  const priceLabel = selected ? formatRupiah(selected.price) : formatPriceRange(product.price, product.priceMax);
  const stockFullyInCart = Boolean(selected && selected.stock > 0 && maxQuantity <= 0);

  return (
    <div>
      <p className="mt-3 text-xl font-medium tabular-nums">{priceLabel}</p>

      <div ref={optionsRef} className="scroll-mt-4">
        {/* Ukuran */}
        <fieldset className="mt-7">
          <div className="flex items-baseline justify-between">
            <legend className="font-medium">Pilih ukuran</legend>
            {size && <span className="text-[15px] text-muted-foreground">{size}</span>}
          </div>
          <div
            className={cn(
              "mt-3 grid grid-cols-4 gap-2 sm:grid-cols-5",
              showSelectionError && !size && "rounded-lg outline outline-1 outline-offset-4 outline-destructive",
            )}
          >
            {product.sizes.map((value) => {
              const state = sizeState(value);
              const active = size === value;
              const soldOut = state !== "available";
              return (
                <button
                  key={value}
                  type="button"
                  disabled={soldOut}
                  onClick={() => selectSize(value)}
                  aria-pressed={active}
                  aria-label={soldOut ? `${value}, stok habis` : undefined}
                  className={cn(
                    optionBase,
                    "h-12 rounded-md",
                    active ? optionActive : optionIdle,
                    soldOut && "cursor-not-allowed line-through decoration-1",
                    soldOut && !active && "bg-surface text-muted-foreground hover:border-border",
                  )}
                >
                  {value}
                </button>
              );
            })}
          </div>
        </fieldset>

        {/* Warna */}
        <fieldset className="mt-6">
          <div className="flex items-baseline justify-between">
            <legend className="font-medium">Pilih warna</legend>
            {color && <span className="text-[15px] text-muted-foreground">{color}</span>}
          </div>
          <div
            className={cn(
              "mt-3 flex flex-wrap gap-2",
              showSelectionError && size && !color && "rounded-lg outline outline-1 outline-offset-4 outline-destructive",
            )}
          >
            {product.colors.map((value) => {
              const state = colorState(value);
              const active = color === value;
              const disabled = state !== "available";
              const swatch = SWATCHES[value.trim().toLowerCase()];
              return (
                <button
                  key={value}
                  type="button"
                  disabled={disabled}
                  onClick={() => selectColor(value)}
                  aria-pressed={active}
                  className={cn(
                    optionBase,
                    "inline-flex h-12 items-center gap-2 rounded-full pr-5",
                    swatch ? "pl-3.5" : "pl-5",
                    active ? optionActive : optionIdle,
                    disabled && "cursor-not-allowed",
                    disabled && !active && "bg-surface text-muted-foreground hover:border-border",
                  )}
                >
                  {swatch && (
                    <span
                      className="size-4 shrink-0 rounded-full border border-foreground/20"
                      style={{ backgroundColor: swatch }}
                      aria-hidden
                    />
                  )}
                  <span className={cn(disabled && "line-through decoration-1")}>{value}</span>
                  {state === "soldout" && (
                    <span className={cn("text-xs font-medium", active ? "text-background/75" : "text-muted-foreground")}>
                      Habis
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </fieldset>

        {showSelectionError && !selected && (
          <p className="mt-3 text-sm font-medium text-destructive" role="alert">
            Pilih {missingLabel} terlebih dahulu.
          </p>
        )}
      </div>

      {/* Stok & jumlah */}
      <div className="mt-6 flex items-center justify-between gap-4">
        <div className="text-[15px]">
          {allSoldOut ? (
            <span className="font-medium text-destructive">Semua ukuran sedang habis</span>
          ) : selected ? (
            selected.stock <= 0 ? (
              <span className="font-medium text-destructive">Stok habis</span>
            ) : selected.stock <= LOW_STOCK_THRESHOLD ? (
              <span className="font-medium text-highlight">Sisa {selected.stock} — segera habis</span>
            ) : (
              <span className="text-muted-foreground">Stok tersedia: {selected.stock}</span>
            )
          ) : (
            <span className="text-muted-foreground">Pilih {missingLabel} untuk melihat stok</span>
          )}
          {inCart > 0 && <p className="mt-0.5 text-sm text-muted-foreground">{inCart} pcs sudah di keranjang</p>}
        </div>

        <div className="flex h-11 shrink-0 items-center rounded-full border border-input" role="group" aria-label="Jumlah">
          <button
            type="button"
            className="flex size-11 items-center justify-center rounded-full disabled:opacity-30"
            onClick={() => setQuantity(Math.max(1, effectiveQuantity - 1))}
            disabled={effectiveQuantity <= 1}
            aria-label="Kurangi jumlah"
          >
            <Minus className="size-4" aria-hidden />
          </button>
          <span className="w-7 text-center text-[15px] font-medium tabular-nums" aria-live="polite">
            {effectiveQuantity}
          </span>
          <button
            type="button"
            className="flex size-11 items-center justify-center rounded-full disabled:opacity-30"
            onClick={() => setQuantity(effectiveQuantity + 1)}
            disabled={!selected || effectiveQuantity >= maxQuantity}
            aria-label="Tambah jumlah"
          >
            <Plus className="size-4" aria-hidden />
          </button>
        </div>
      </div>

      <div ref={actionsRef} className="mt-6 space-y-3">
        {allSoldOut ? (
          <Button size="xl" className="w-full" disabled>
            Stok habis
          </Button>
        ) : stockFullyInCart ? (
          <Button size="xl" className="w-full" disabled>
            Semua stok sudah di keranjang
          </Button>
        ) : (
          <AddToCartButton
            product={product}
            variant={selected}
            quantity={effectiveQuantity}
            onRequireSelection={requireSelection}
          />
        )}
        {siteConfig.whatsappNumber && (
          <Button asChild size="xl" variant="outline" className="w-full">
            <a
              href={whatsappUrl(siteConfig.whatsapp.productMessage(product.name))}
              target="_blank"
              rel="noopener noreferrer"
            >
              {allSoldOut ? "Tanya ketersediaan via WhatsApp" : "Tanya via WhatsApp"}
            </a>
          </Button>
        )}
      </div>

      {/* HP: harga + tombol beli selalu terjangkau jempol saat tombol di atas sudah tergulir. */}
      <StickyActionBar watch={actionsRef}>
        <div className="flex items-center gap-3">
          <div className="min-w-0 flex-1">
            <p className="truncate text-xs text-muted-foreground">
              {selected ? `${selected.size} / ${selected.color} · ${effectiveQuantity} pcs` : product.name}
            </p>
            <p className="truncate text-base leading-tight font-semibold tabular-nums">{priceLabel}</p>
          </div>
          {allSoldOut || stockFullyInCart ? (
            <Button size="lg" className="shrink-0" disabled>
              {allSoldOut ? "Stok habis" : "Sudah di keranjang"}
            </Button>
          ) : (
            <AddToCartButton
              product={product}
              variant={selected}
              quantity={effectiveQuantity}
              onRequireSelection={requireSelection}
              size="lg"
              label={selected ? "Tambah ke keranjang" : `Pilih ${missingLabel.split(" ")[0]}`}
              className="w-auto shrink-0"
            />
          )}
        </div>
      </StickyActionBar>
    </div>
  );
}
