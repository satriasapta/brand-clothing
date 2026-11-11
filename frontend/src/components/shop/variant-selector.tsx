"use client";

import { Minus, Plus } from "lucide-react";
import { useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { siteConfig, whatsappUrl } from "@/config/site";
import { formatPriceRange, formatRupiah } from "@/lib/format";
import { cn } from "@/lib/utils";
import { MAX_ITEM_QUANTITY, useCartHydrated, useCartStore } from "@/store/cart-store";
import type { ProductDetail } from "@/types/api";
import { AddToCartButton } from "./add-to-cart-button";

type OptionState = "available" | "soldout" | "missing";

const LOW_STOCK_THRESHOLD = 5;

export function VariantSelector({ product }: { product: ProductDetail }) {
  const [size, setSize] = useState<string | null>(product.sizes.length === 1 ? product.sizes[0] : null);
  const [color, setColor] = useState<string | null>(product.colors.length === 1 ? product.colors[0] : null);
  const [quantity, setQuantity] = useState(1);
  const [showSelectionError, setShowSelectionError] = useState(false);

  const hydrated = useCartHydrated();
  const cartItems = useCartStore((state) => state.items);

  const findVariant = (s: string | null, c: string | null) =>
    s && c ? product.variants.find((variant) => variant.size === s && variant.color === c) : undefined;
  const selected = findVariant(size, color);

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

  const missingLabel = !size && !color ? "ukuran dan warna" : !size ? "ukuran" : "warna";

  return (
    <div>
      <p className="mt-4 text-xl tabular-nums">
        {selected ? formatRupiah(selected.price) : formatPriceRange(product.price, product.priceMax)}
      </p>

      {/* Ukuran */}
      <fieldset className="mt-8">
        <div className="flex items-baseline justify-between">
          <legend className="text-sm font-medium">Ukuran</legend>
          {size && <span className="text-sm text-muted-foreground">{size}</span>}
        </div>
        <div
          className={cn(
            "mt-3 grid grid-cols-4 gap-2 sm:grid-cols-5",
            showSelectionError && !size && "outline outline-1 outline-offset-4 outline-destructive",
          )}
        >
          {product.sizes.map((value) => {
            const state = sizeState(value);
            const active = size === value;
            return (
              <button
                key={value}
                type="button"
                onClick={() => selectSize(value)}
                aria-pressed={active}
                className={cn(
                  "h-12 border text-sm transition-colors",
                  active
                    ? "border-foreground bg-foreground text-background"
                    : "border-border hover:border-foreground",
                  state === "soldout" && !active && "text-muted-foreground line-through decoration-1",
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
          <legend className="text-sm font-medium">Warna</legend>
          {color && <span className="text-sm text-muted-foreground">{color}</span>}
        </div>
        <div
          className={cn(
            "mt-3 flex flex-wrap gap-2",
            showSelectionError && size && !color && "outline outline-1 outline-offset-4 outline-destructive",
          )}
        >
          {product.colors.map((value) => {
            const state = colorState(value);
            const active = color === value;
            const disabled = state !== "available";
            return (
              <button
                key={value}
                type="button"
                disabled={disabled}
                onClick={() => selectColor(value)}
                aria-pressed={active}
                className={cn(
                  "inline-flex h-12 items-center gap-2 border px-4 text-sm transition-colors",
                  active
                    ? "border-foreground bg-foreground text-background"
                    : "border-border hover:border-foreground",
                  disabled && "cursor-not-allowed text-muted-foreground hover:border-border",
                )}
              >
                {value}
                {state === "soldout" && <span className="text-xs font-medium text-destructive">Habis</span>}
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

      {/* Stok & jumlah */}
      <div className="mt-6 flex items-center justify-between gap-4">
        <div className="text-sm">
          {selected ? (
            selected.stock <= 0 ? (
              <span className="font-medium text-destructive">Stok habis</span>
            ) : selected.stock <= LOW_STOCK_THRESHOLD ? (
              <span className="font-medium text-highlight">Sisa {selected.stock} — segera habis</span>
            ) : (
              <span className="text-muted-foreground">Stok tersedia: {selected.stock}</span>
            )
          ) : (
            <span className="text-muted-foreground">Pilih varian untuk melihat stok</span>
          )}
          {inCart > 0 && <p className="mt-0.5 text-muted-foreground">{inCart} pcs sudah di keranjang</p>}
        </div>

        <div className="flex h-11 items-center border" aria-label="Jumlah">
          <button
            type="button"
            className="flex size-11 items-center justify-center disabled:opacity-30"
            onClick={() => setQuantity(Math.max(1, effectiveQuantity - 1))}
            disabled={effectiveQuantity <= 1}
            aria-label="Kurangi jumlah"
          >
            <Minus className="size-4" />
          </button>
          <span className="w-8 text-center text-[15px] font-medium tabular-nums" aria-live="polite">
            {effectiveQuantity}
          </span>
          <button
            type="button"
            className="flex size-11 items-center justify-center disabled:opacity-30"
            onClick={() => setQuantity(effectiveQuantity + 1)}
            disabled={!selected || effectiveQuantity >= maxQuantity}
            aria-label="Tambah jumlah"
          >
            <Plus className="size-4" />
          </button>
        </div>
      </div>

      <div className="mt-6 space-y-3">
        {selected && selected.stock > 0 && maxQuantity <= 0 ? (
          <Button size="xl" className="w-full" disabled>
            Semua stok sudah di keranjang
          </Button>
        ) : (
          <AddToCartButton
            product={product}
            variant={selected}
            quantity={effectiveQuantity}
            onRequireSelection={() => setShowSelectionError(true)}
          />
        )}
        {siteConfig.whatsappNumber && (
          <Button asChild size="xl" variant="outline" className="w-full">
            <a
              href={whatsappUrl(siteConfig.whatsapp.productMessage(product.name))}
              target="_blank"
              rel="noopener noreferrer"
            >
              Tanya via WhatsApp
            </a>
          </Button>
        )}
      </div>
    </div>
  );
}
