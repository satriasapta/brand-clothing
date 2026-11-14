"use client";

import Image from "next/image";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useRef, useState, type KeyboardEvent } from "react";
import { cn } from "@/lib/utils";
import type { ProductImage } from "@/types/api";
import { ProductImageBox } from "./product-card";

const navButton =
  "inline-flex size-11 items-center justify-center rounded-full bg-background shadow-[0_2px_10px_rgba(0,0,0,0.14)] transition-colors hover:bg-foreground hover:text-background";

/**
 * Galeri foto produk. Semua foto berjajar dalam satu lintasan geser (scroll-snap), jadi di HP cukup
 * digeser dengan jari. Tombol panah, tombol keyboard ←/→, dan thumbnail (desktop) menggerakkan
 * lintasan yang sama, sehingga tidak ada cara yang wajib memakai gestur.
 */
export function ProductGallery({
  images,
  productName,
  className,
}: {
  images: ProductImage[];
  productName: string;
  className?: string;
}) {
  const trackRef = useRef<HTMLDivElement>(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const count = images.length;

  if (count === 0) {
    return <ProductImageBox src={null} alt={productName} className={cn("aspect-[4/5] w-full", className)} />;
  }

  function goTo(index: number, instant = false) {
    const track = trackRef.current;
    if (!track) return;
    const target = (index + count) % count;
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    track.scrollTo({ left: target * track.clientWidth, behavior: instant || reduceMotion ? "auto" : "smooth" });
  }

  function handleScroll() {
    const track = trackRef.current;
    if (!track || track.clientWidth === 0) return;
    const index = Math.round(track.scrollLeft / track.clientWidth);
    setActiveIndex(Math.min(count - 1, Math.max(0, index)));
  }

  function handleKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key === "ArrowRight") {
      event.preventDefault();
      goTo(activeIndex + 1);
    } else if (event.key === "ArrowLeft") {
      event.preventDefault();
      goTo(activeIndex - 1);
    }
  }

  return (
    <div className={cn("flex flex-col gap-3 lg:flex-row-reverse lg:items-start lg:gap-3", className)}>
      <div className="relative min-w-0 flex-1">
        <div
          ref={trackRef}
          onScroll={handleScroll}
          onKeyDown={handleKeyDown}
          tabIndex={count > 1 ? 0 : undefined}
          role="group"
          aria-roledescription="carousel"
          aria-label={`Foto ${productName}`}
          className="scrollbar-none flex snap-x snap-mandatory overflow-x-auto"
        >
          {images.map((image, index) => (
            <div
              key={image.id}
              role="group"
              aria-roledescription="slide"
              aria-label={`Foto ${index + 1} dari ${count}`}
              className="relative aspect-[4/5] w-full shrink-0 snap-center bg-surface"
            >
              <Image
                src={image.url}
                alt={image.alt ?? productName}
                fill
                sizes="(min-width: 1024px) 55vw, 100vw"
                preload={index === 0}
                loading={index === 0 ? undefined : "lazy"}
                className="object-cover"
              />
            </div>
          ))}
        </div>

        {count > 1 && (
          <>
            <p
              className="pointer-events-none absolute bottom-3 left-3 rounded-full bg-background/90 px-3 py-1.5 text-xs font-medium tabular-nums"
              aria-hidden
            >
              {activeIndex + 1} / {count}
            </p>
            <div className="absolute right-3 bottom-3 flex gap-2">
              <button type="button" onClick={() => goTo(activeIndex - 1)} aria-label="Foto sebelumnya" className={navButton}>
                <ChevronLeft className="size-5" aria-hidden />
              </button>
              <button type="button" onClick={() => goTo(activeIndex + 1)} aria-label="Foto berikutnya" className={navButton}>
                <ChevronRight className="size-5" aria-hidden />
              </button>
            </div>
          </>
        )}
      </div>

      {count > 1 && (
        <div className="scrollbar-none hidden w-20 shrink-0 flex-col gap-2 overflow-y-auto p-1 lg:flex lg:max-h-[calc(100vh-9rem)]">
          {images.map((image, index) => (
            <button
              key={image.id}
              type="button"
              onClick={() => goTo(index)}
              onMouseEnter={() => goTo(index, true)}
              aria-label={`Lihat foto ${index + 1}`}
              aria-current={index === activeIndex}
              className={cn(
                "relative aspect-[4/5] w-full shrink-0 overflow-hidden rounded-md bg-surface transition",
                index === activeIndex ? "ring-2 ring-foreground ring-offset-2" : "opacity-70 hover:opacity-100",
              )}
            >
              <Image src={image.url} alt="" fill sizes="72px" className="object-cover" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
