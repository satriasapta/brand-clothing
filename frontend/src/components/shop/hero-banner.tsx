import Image from "next/image";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { siteConfig } from "@/config/site";
import { formatRupiah } from "@/lib/format";
import type { ProductSummary } from "@/types/api";
import { ProductImageBox } from "./product-card";

/**
 * Hero beranda: teks di kiri, gambar di kanan.
 * Jika `siteConfig.hero.image` diisi → satu foto koleksi. Jika kosong → dua produk asli dari katalog,
 * supaya beranda tidak pernah menampilkan gambar placeholder.
 */
export function HeroBanner({ products }: { products: ProductSummary[] }) {
  const hero = siteConfig.hero;
  const tiles = products.slice(0, 2);
  const hasVisual = Boolean(hero.image) || tiles.length > 0;

  return (
    <section aria-labelledby="hero-title" className="container-shop pt-6 pb-14 sm:pt-8 lg:pb-20">
      <div className="grid gap-8 lg:grid-cols-12 lg:gap-5">
        <div className={hasVisual ? "flex flex-col justify-end lg:col-span-5 lg:pr-8 lg:pb-1" : "max-w-3xl lg:col-span-12"}>
          <p className="label-caps">{hero.eyebrow}</p>
          <h1 id="hero-title" className="heading-display mt-4 text-[44px] sm:text-6xl xl:text-7xl">
            {hero.title}
          </h1>
          <p className="mt-5 max-w-md text-[15px] leading-7 text-foreground/75">{hero.subtitle}</p>
          <div className="mt-8 flex flex-wrap items-center gap-x-7 gap-y-4">
            <Button asChild size="xl">
              <Link href={hero.primaryCta.href}>{hero.primaryCta.label}</Link>
            </Button>
            <Link href={hero.secondaryCta.href} className="link-underline text-[15px] font-medium">
              {hero.secondaryCta.label}
            </Link>
          </div>
        </div>

        {hero.image ? (
          <div className="relative aspect-[4/5] overflow-hidden bg-surface sm:aspect-[16/10] lg:col-span-7 lg:aspect-[7/6]">
            <Image src={hero.image} alt={hero.imageAlt} fill priority unoptimized sizes="(min-width: 1024px) 58vw, 100vw" className="object-cover" />
          </div>
        ) : (
          tiles.length > 0 && (
            <div className="grid grid-cols-2 gap-3 lg:col-span-7 lg:gap-5">
              {tiles.map((product, index) => (
                <Link
                  key={product.id}
                  href={`/products/${product.slug}`}
                  className={index === 1 && tiles.length === 2 ? "group lg:mt-16" : "group"}
                >
                  <ProductImageBox
                    src={product.imageUrl}
                    alt={product.name}
                    priority
                    hoverZoom
                    sizes="(min-width: 1024px) 28vw, 50vw"
                    className="aspect-[3/4]"
                  />
                  <p className="mt-3 flex flex-col gap-x-3 text-sm sm:flex-row sm:justify-between">
                    <span className="font-medium group-hover:underline group-hover:underline-offset-4">{product.name}</span>
                    <span className="tabular-nums text-muted-foreground">{formatRupiah(product.price)}</span>
                  </p>
                </Link>
              ))}
            </div>
          )
        )}
      </div>
    </section>
  );
}
