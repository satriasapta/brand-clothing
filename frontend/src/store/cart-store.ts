"use client";

import { useEffect, useSyncExternalStore } from "react";
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import type { CartItemInput, CartLine } from "@/types/api";

// Keranjang disimpan di localStorage (key `cart-v1`). Harga di sini hanya untuk tampilan —
// server selalu menghitung ulang lewat POST /cart/validate.

export const MAX_ITEM_QUANTITY = 99;
export const MAX_CART_LINES = 50;

export interface CartItem {
  variantId: string;
  productId: string;
  slug: string;
  name: string;
  size: string;
  color: string;
  imageUrl: string | null;
  unitPrice: number;
  /** Stok terakhir yang diketahui (batas jumlah di UI). */
  stock: number;
  quantity: number;
}

interface AddResult {
  /** Jumlah total varian ini di keranjang setelah ditambahkan. */
  quantity: number;
  /** true jika jumlah dibatasi stok / batas maksimum. */
  capped: boolean;
  /** false jika keranjang sudah penuh (maks. 50 item berbeda). */
  ok: boolean;
}

interface CartState {
  items: CartItem[];
  addItem: (item: Omit<CartItem, "quantity">, quantity: number) => AddResult;
  updateQuantity: (variantId: string, quantity: number) => void;
  removeItem: (variantId: string) => void;
  clear: () => void;
  /** Perbarui harga/stok dari hasil validasi server; kembalikan baris yang jumlahnya dikoreksi. */
  syncFromServer: (lines: CartLine[]) => CartLine[];
}

function maxQuantity(stock: number): number {
  return Math.max(0, Math.min(stock, MAX_ITEM_QUANTITY));
}

export const useCartStore = create<CartState>()(
  persist(
    (set, get) => ({
      items: [],

      addItem: (item, quantity) => {
        const items = get().items;
        const existing = items.find((entry) => entry.variantId === item.variantId);
        if (!existing && items.length >= MAX_CART_LINES) {
          return { quantity: 0, capped: false, ok: false };
        }

        const limit = maxQuantity(item.stock);
        const desired = (existing?.quantity ?? 0) + quantity;
        const finalQuantity = Math.min(desired, limit);

        set({
          items: existing
            ? items.map((entry) =>
                entry.variantId === item.variantId ? { ...entry, ...item, quantity: finalQuantity } : entry,
              )
            : [...items, { ...item, quantity: finalQuantity }],
        });
        return { quantity: finalQuantity, capped: finalQuantity < desired, ok: true };
      },

      updateQuantity: (variantId, quantity) =>
        set({
          items: get().items.map((entry) =>
            entry.variantId === variantId
              ? { ...entry, quantity: Math.max(1, Math.min(quantity, MAX_ITEM_QUANTITY)) }
              : entry,
          ),
        }),

      removeItem: (variantId) =>
        set({ items: get().items.filter((entry) => entry.variantId !== variantId) }),

      clear: () => set({ items: [] }),

      syncFromServer: (lines) => {
        const byVariant = new Map(lines.map((line) => [line.variantId, line]));
        const adjusted: CartLine[] = [];
        let changed = false;

        const next = get().items.map((entry) => {
          const line = byVariant.get(entry.variantId);
          if (!line || line.status === "UNAVAILABLE" || line.productName === null) return entry;

          const updated: CartItem = {
            ...entry,
            name: line.productName,
            slug: line.slug ?? entry.slug,
            size: line.size ?? entry.size,
            color: line.color ?? entry.color,
            imageUrl: line.imageUrl,
            unitPrice: line.unitPrice,
            stock: line.stock,
            quantity:
              line.status === "QUANTITY_ADJUSTED" && line.quantity > 0 ? line.quantity : entry.quantity,
          };
          if (line.status === "QUANTITY_ADJUSTED" && line.quantity > 0) adjusted.push(line);

          const differs = (Object.keys(updated) as (keyof CartItem)[]).some(
            (key) => updated[key] !== entry[key],
          );
          if (differs) changed = true;
          return differs ? updated : entry;
        });

        if (changed) set({ items: next });
        return adjusted;
      },
    }),
    {
      name: "cart-v1",
      version: 1,
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({ items: state.items }),
      // Dimuat setelah mount agar HTML server & client sama (hindari hydration mismatch).
      skipHydration: true,
    },
  ),
);

/** true setelah isi keranjang dimuat dari localStorage (selalu false saat render server). */
export function useCartHydrated(): boolean {
  const hydrated = useSyncExternalStore(
    (onChange) => useCartStore.persist.onFinishHydration(onChange),
    () => useCartStore.persist.hasHydrated(),
    () => false,
  );

  useEffect(() => {
    if (!useCartStore.persist.hasHydrated()) {
      void useCartStore.persist.rehydrate();
    }
  }, []);

  return hydrated;
}

/** Payload items untuk API (variantId + quantity). */
export function toCartPayload(items: CartItem[]): CartItemInput[] {
  return items.map((item) => ({ variantId: item.variantId, quantity: item.quantity }));
}

export function selectCartCount(state: CartState): number {
  return state.items.reduce((sum, item) => sum + item.quantity, 0);
}
