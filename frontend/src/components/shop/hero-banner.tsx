import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { siteConfig } from "@/config/site";
import { formatRupiah } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { ProductSummary } from "@/types/api";
import { ProductImageBox } from "./product-card";

// Tombol di atas bidang gelap: putih pekat untuk aksi utama, garis putih untuk aksi kedua.
const onDarkPrimary = "bg-background px-6 text-foreground hover:bg-background/85 sm:px-8";
const onDarkOutline =
  "border-background/60 bg-transparent px-6 text-background hover:border-background hover:bg-transparent hover:text-background sm:px-8";

// Teks di atas foto: bayangan lembut menjaga huruf tetap terbaca walau fotonya terang.
const onPhotoText = "[text-shadow:0_1px_22px_rgb(0_0_0/0.55)]";

function HeroCopy({ onPhoto = false }: { onPhoto?: boolean }) {
  const hero = siteConfig.hero;
  return (
    <>
      <p
        className={cn(
          "text-xs font-semibold tracking-[0.08em] uppercase",
          onPhoto ? cn("text-background", onPhotoText) : "text-background/75",
        )}
      >
        {hero.eyebrow}
      </p>
      <h1
        id="hero-title"
        className={cn(
          "display mt-4 text-[clamp(2.75rem,13.5vw,4.5rem)] lg:text-[clamp(4rem,6.4vw,7rem)]",
          onPhoto && onPhotoText,
        )}
      >
        {hero.title}
      </h1>
      <p
        className={cn(
          "mt-5 max-w-md text-base leading-7",
          onPhoto ? cn("text-background", onPhotoText) : "text-background/80",
        )}
      >
        {hero.subtitle}
      </p>
      <div className="mt-8 flex flex-wrap gap-3">
        <Button asChild size="xl" className={onDarkPrimary}>
          <Link href={hero.primaryCta.href}>{hero.primaryCta.label}</Link>
        </Button>
        <Button asChild size="xl" variant="outline" className={onDarkOutline}>
          <Link href={hero.secondaryCta.href}>{hero.secondaryCta.label}</Link>
        </Button>
      </div>
    </>
  );
}

/**
 * Hero beranda, selebar layar.
 * - `siteConfig.hero.image` diisi → foto koleksi memenuhi layar, teks di atas foto (dengan lapisan gelap
 *   di bawah agar tetap terbaca).
 * - Kosong → foto satu produk pilihan berdampingan dengan panel hitam berisi judul. Di HP foto tampil
 *   lebih dulu, baru judul, jadi beranda tidak pernah dibuka dengan dinding teks atau gambar kosong.
 *   Di tablet fotonya dibuat lebih pendek supaya judul tetap terlihat di layar pertama.
 */
export function HeroBanner({ product }: { product?: ProductSummary }) {
  const hero = siteConfig.hero;

  if (hero.image) {
    return (
      <section aria-labelledby="hero-title" className="relative isolate overflow-hidden bg-foreground text-background">
        <div className="relative h-[min(82svh,720px)] min-h-[480px] lg:h-[min(86svh,820px)]">
          <Image src={hero.image} alt={hero.imageAlt} fill preload sizes="100vw" className="object-cover" />
          {/* Lapisan gelap dari bawah: pekat di area teks, nyaris bening di bagian atas foto. */}
          <div
            className="absolute inset-0 bg-linear-to-t from-black/85 via-black/55 via-50% to-black/5"
            aria-hidden
          />
          <div className="container-shop absolute inset-x-0 bottom-0 pb-9 lg:pb-14">
            <HeroCopy onPhoto />
          </div>
        </div>
      </section>
    );
  }

  return (
    <section aria-labelledby="hero-title" className="bg-foreground text-background">
      <div className="grid lg:grid-cols-2">
        {product && (
          <Link
            href={`/products/${product.slug}`}
            className="group relative block lg:order-2"
            aria-label={`${product.name}, ${formatRupiah(product.price)}`}
          >
            <ProductImageBox
              src={product.imageUrl}
              alt=""
              preload
              hoverZoom
              sizes="(min-width: 1024px) 50vw, 100vw"
              className="aspect-[4/5] sm:aspect-[16/11] lg:aspect-auto lg:h-full lg:min-h-[min(84svh,780px)]"
            />
            <span className="absolute bottom-4 left-4 inline-flex max-w-[calc(100%-2rem)] items-center gap-2 rounded-full bg-background py-2.5 pr-3 pl-4 text-sm font-medium text-foreground">
              <span className="truncate">{product.name}</span>
              <span className="shrink-0 font-normal text-muted-foreground tabular-nums">
                {formatRupiah(product.price)}
              </span>
              <ArrowUpRight className="size-4 shrink-0" aria-hidden />
            </span>
          </Link>
        )}

        {/* Tepi kiri teks sejajar dengan isi header, juga di layar yang lebih lebar dari kontainer. */}
        <div
          className={cn(
            "flex flex-col justify-end px-[var(--gutter)] py-10 lg:py-16 lg:pr-12 lg:pl-[max(var(--gutter),calc((100vw-1440px)/2+var(--gutter)))]",
            !product && "lg:col-span-2 lg:min-h-[60svh]",
          )}
        >
          <HeroCopy />
        </div>
      </div>
    </section>
  );
}
