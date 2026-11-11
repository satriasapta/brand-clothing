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
    return <ProductImageBox src={null} alt={productName} className="aspect-[4/5] w-full" />;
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
                "relative aspect-[4/5] w-16 shrink-0 overflow-hidden bg-surface transition",
                index === activeIndex ? "outline outline-1 -outline-offset-1 outline-foreground" : "opacity-70 hover:opacity-100",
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
          className="aspect-[4/5] w-full"
        />
        {images.length > 1 && (
          <div className="absolute right-3 bottom-3 flex gap-px">
            <button
              type="button"
              onClick={() => go(-1)}
              aria-label="Gambar sebelumnya"
              className="flex size-10 items-center justify-center bg-background hover:bg-foreground hover:text-background"
            >
              <ChevronLeft className="size-5" />
            </button>
            <button
              type="button"
              onClick={() => go(1)}
              aria-label="Gambar berikutnya"
              className="flex size-10 items-center justify-center bg-background hover:bg-foreground hover:text-background"
            >
              <ChevronRight className="size-5" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
