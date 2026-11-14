"use client";

import { useEffect, useRef, useState, type ReactNode, type RefObject } from "react";
import { cn } from "@/lib/utils";

/**
 * Bar aksi yang menempel di bawah layar HP (beli, checkout, bayar). Muncul hanya saat tombol
 * utama di halaman (`watch`) sedang tidak terlihat, jadi tidak pernah ada dua tombol yang sama
 * di layar. Tingginya ditulis ke --bottom-bar-h agar tombol WhatsApp dan footer memberi ruang.
 */
export function StickyActionBar({
  watch,
  children,
  className,
}: {
  /** Tombol utama di alur halaman yang digantikan bar ini saat keluar layar. */
  watch: RefObject<HTMLElement | null>;
  children: ReactNode;
  className?: string;
}) {
  const barRef = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const target = watch.current;
    if (!target) return;
    const observer = new IntersectionObserver(([entry]) => setVisible(!entry.isIntersecting));
    observer.observe(target);
    return () => observer.disconnect();
  }, [watch]);

  useEffect(() => {
    const root = document.documentElement;
    const desktop = window.matchMedia("(min-width: 1024px)");
    const apply = () => {
      const height = visible && !desktop.matches ? (barRef.current?.offsetHeight ?? 0) : 0;
      root.style.setProperty("--bottom-bar-h", `${height}px`);
    };
    apply();
    desktop.addEventListener("change", apply);
    return () => {
      desktop.removeEventListener("change", apply);
      root.style.removeProperty("--bottom-bar-h");
    };
  }, [visible]);

  return (
    <div
      ref={barRef}
      // Saat tersembunyi, isinya tidak bisa difokus maupun dibacakan pembaca layar.
      inert={!visible}
      className={cn(
        "px-gutter fixed inset-x-0 bottom-0 z-40 border-t bg-background pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] transition-transform duration-300 ease-smooth lg:hidden",
        visible ? "translate-y-0" : "translate-y-full",
        className,
      )}
    >
      {children}
    </div>
  );
}
