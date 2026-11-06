"use client";

import Image from "next/image";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useState } from "react";
import { cn } from "@/lib/utils";
import type { ProductImage } from "@/types/api";
import { ProductImageBox } from "./product-card";

export function ProductGallery({ images, productName }: { images: ProductImage[]; productName: string }) {
  const [activeIndex, setActiveIndex] = useState(0);

  if (images.length === 0) {
    return <ProductImageBox src={null} alt={productName} className="aspect-[4/5] w-full rounded-lg" />;
  }

  const active = images[Math.min(activeIndex, images.length - 1)];
  const go = (delta: number) => setActiveIndex((index) => (index + delta + images.length) % images.length);

  return (
    <div className="flex flex-col-reverse gap-3 lg:flex-row lg:gap-4">
      {images.length > 1 && (
        <div className="scrollbar-none flex gap-2 overflow-x-auto lg:max-h-[calc(100vh-8rem)] lg:w-16 lg:shrink-0 lg:flex-col lg:overflow-y-auto">
          {images.map((image, index) => (
            <button
              key={image.id}
              type="button"
              onClick={() => setActiveIndex(index)}
              onMouseEnter={() => setActiveIndex(index)}
              aria-label={`Lihat gambar ${index + 1}`}
              aria-current={index === activeIndex}
              className={cn(
                "relative aspect-square w-16 shrink-0 overflow-hidden rounded-md bg-surface transition",
                index === activeIndex ? "ring-2 ring-foreground ring-offset-0" : "opacity-80 hover:opacity-100",
              )}
            >
              <Image src={image.url} alt="" fill unoptimized sizes="64px" className="object-cover" />
            </button>
          ))}
        </div>
      )}

      <div className="relative flex-1">
        <ProductImageBox
          key={active.id}
          src={active.url}
          alt={active.alt ?? productName}
          priority
          sizes="(min-width: 1024px) 55vw, 100vw"
          className="aspect-[4/5] w-full rounded-lg"
        />
        {images.length > 1 && (
          <div className="absolute right-4 bottom-4 flex gap-2">
            <button
              type="button"
              onClick={() => go(-1)}
              aria-label="Gambar sebelumnya"
              className="flex size-9 items-center justify-center rounded-full bg-white/90 shadow-sm hover:bg-white"
            >
              <ChevronLeft className="size-5" />
            </button>
            <button
              type="button"
              onClick={() => go(1)}
              aria-label="Gambar berikutnya"
              className="flex size-9 items-center justify-center rounded-full bg-white/90 shadow-sm hover:bg-white"
            >
              <ChevronRight className="size-5" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
