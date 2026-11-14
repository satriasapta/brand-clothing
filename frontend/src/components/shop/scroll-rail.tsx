"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { cn } from "@/lib/utils";

const arrowButton =
  "inline-flex size-11 items-center justify-center rounded-full bg-surface transition-colors hover:bg-border disabled:opacity-40 disabled:hover:bg-surface";

/**
 * Deretan geser horizontal dengan judul. Di HP digeser dengan jari (kartu berikutnya sengaja
 * terlihat sebagian sebagai petunjuk); di layar lebar ada tombol panah, yang hanya tampil bila
 * isinya memang melebihi lebar layar.
 */
export function ScrollRail({
  title,
  titleId,
  action,
  children,
  className,
  trackClassName,
}: {
  title: string;
  titleId: string;
  /** Tautan di kanan judul, mis. "Lihat semua". */
  action?: ReactNode;
  /** Item deretan; tiap item mengatur lebarnya sendiri dan memakai `snap-start shrink-0`. */
  children: ReactNode;
  className?: string;
  trackClassName?: string;
}) {
  const trackRef = useRef<HTMLDivElement>(null);
  const [state, setState] = useState({ scrollable: false, atStart: true, atEnd: false });

  useEffect(() => {
    const track = trackRef.current;
    if (!track) return;

    const update = () => {
      const max = track.scrollWidth - track.clientWidth;
      const next = { scrollable: max > 4, atStart: track.scrollLeft <= 4, atEnd: track.scrollLeft >= max - 4 };
      setState((prev) =>
        prev.scrollable === next.scrollable && prev.atStart === next.atStart && prev.atEnd === next.atEnd
          ? prev
          : next,
      );
    };

    // ResizeObserver memanggil `update` sekali saat mulai mengamati, lalu tiap ukuran berubah.
    const observer = new ResizeObserver(update);
    observer.observe(track);
    track.addEventListener("scroll", update, { passive: true });
    return () => {
      observer.disconnect();
      track.removeEventListener("scroll", update);
    };
  }, []);

  function page(direction: 1 | -1) {
    const track = trackRef.current;
    if (!track) return;
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    track.scrollBy({ left: direction * track.clientWidth * 0.8, behavior: reduceMotion ? "auto" : "smooth" });
  }

  return (
    <section aria-labelledby={titleId} className={className}>
      <div className="mb-5 flex items-end justify-between gap-4">
        <h2 id={titleId} className="section-title">
          {title}
        </h2>
        <div className="flex shrink-0 items-center gap-4">
          {action}
          {state.scrollable && (
            <div className="hidden gap-2 md:flex">
              <button
                type="button"
                onClick={() => page(-1)}
                disabled={state.atStart}
                aria-label={`Geser ${title} ke kiri`}
                className={arrowButton}
              >
                <ChevronLeft className="size-5" aria-hidden />
              </button>
              <button
                type="button"
                onClick={() => page(1)}
                disabled={state.atEnd}
                aria-label={`Geser ${title} ke kanan`}
                className={arrowButton}
              >
                <ChevronRight className="size-5" aria-hidden />
              </button>
            </div>
          )}
        </div>
      </div>
      <div ref={trackRef} className={cn("rail gap-3 sm:gap-4", trackClassName)}>
        {children}
      </div>
    </section>
  );
}
