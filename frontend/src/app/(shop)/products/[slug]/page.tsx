import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cache } from "react";
import { ChevronDown } from "lucide-react";
import type { ReactNode } from "react";
import { ProductGallery } from "@/components/shop/product-gallery";
import { ProductRail } from "@/components/shop/product-grid";
import { Reveal } from "@/components/shop/reveal";
import { VariantSelector } from "@/components/shop/variant-selector";
import { WhatsAppMessage } from "@/components/shop/whatsapp-button";
import { siteConfig } from "@/config/site";
import { isNotFound, serverGet, serverGetPaginated } from "@/lib/api-server";
import { buildCatalogHref } from "@/lib/catalog";
import { formatWeight } from "@/lib/format";
import type { ProductDetail, ProductSummary } from "@/types/api";

type Params = Promise<{ slug: string }>;

// Dideduplikasi antara generateMetadata & halaman dalam satu request.
const getProduct = cache(async (slug: string) =>
  serverGet<ProductDetail>(`/products/${encodeURIComponent(slug)}`),
);

const RELATED_LIMIT = 8;

/**
 * "Kamu mungkin juga suka": produk lain di kategori yang sama; jika kurang dari 4, dilengkapi
 * produk terbaru. Gagal memuat tidak boleh menggagalkan halaman produk.
 */
async function getRelated(product: ProductDetail): Promise<ProductSummary[]> {
  try {
    const sameCategory = await serverGetPaginated<ProductSummary>(
      `/products?category=${encodeURIComponent(product.category.slug)}&limit=${RELATED_LIMIT + 1}`,
    );
    let related = sameCategory.data.filter((item) => item.id !== product.id);
    if (related.length < 4) {
      const newest = await serverGetPaginated<ProductSummary>(`/products?sort=newest&limit=${RELATED_LIMIT + 1}`);
      const seen = new Set([product.id, ...related.map((item) => item.id)]);
      related = [...related, ...newest.data.filter((item) => !seen.has(item.id))];
    }
    return related.slice(0, RELATED_LIMIT);
  } catch {
    return [];
  }
}

/** Lipatan info produk (deskripsi, pengiriman, pengembalian). */
function InfoSection({ title, defaultOpen, children }: { title: string; defaultOpen?: boolean; children: ReactNode }) {
  return (
    <details className="disclosure border-b" open={defaultOpen}>
      <summary>
        {title}
        <ChevronDown aria-hidden />
      </summary>
      <div className="pb-5 text-[15px] leading-7 text-foreground/85">{children}</div>
    </details>
  );
}

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { slug } = await params;
  let product: ProductDetail;
  try {
    product = await getProduct(slug);
  } catch {
    return { title: "Produk tidak ditemukan" };
  }

  const description = product.description.replace(/\s+/g, " ").slice(0, 160);
  const image = product.images[0];

  // Preview link di WhatsApp/Instagram memakai Open Graph (gambar pertama produk).
  return {
    title: product.name,
    description,
    alternates: { canonical: `/products/${product.slug}` },
    openGraph: {
      type: "website",
      title: `${product.name} | ${siteConfig.name}`,
      description,
      url: `/products/${product.slug}`,
      images: image ? [{ url: image.url, alt: image.alt ?? product.name }] : undefined,
    },
    twitter: {
      card: image ? "summary_large_image" : "summary",
      title: product.name,
      description,
      images: image ? [image.url] : undefined,
    },
  };
}

export default async function ProductPage({ params }: { params: Params }) {
  const { slug } = await params;

  let product: ProductDetail;
  try {
    product = await getProduct(slug);
  } catch (error) {
    if (isNotFound(error)) notFound();
    throw error;
  }

  const related = await getRelated(product);

  return (
    <div className="container-shop pb-8">
      <WhatsAppMessage text={siteConfig.whatsapp.productMessage(product.name)} />

      <nav aria-label="Breadcrumb" className="py-3 text-sm text-muted-foreground lg:py-5">
        <ol className="flex flex-wrap items-center gap-1.5">
          <li>
            <Link href="/" className="hover:text-foreground">
              Beranda
            </Link>
          </li>
          <li aria-hidden>/</li>
          <li>
            <Link href={buildCatalogHref({ category: product.category.slug })} className="hover:text-foreground">
              {product.category.name}
            </Link>
          </li>
          <li aria-hidden>/</li>
          <li className="text-foreground" aria-current="page">
            {product.name}
          </li>
        </ol>
      </nav>

      <div className="lg:grid lg:grid-cols-[minmax(0,1fr)_400px] lg:gap-12 xl:grid-cols-[minmax(0,1fr)_440px] xl:gap-16">
        {/* HP: galeri menempel ke tepi layar. */}
        <ProductGallery images={product.images} productName={product.name} className="bleed-mobile" />

        <div
          className="mt-6 transition-[top] duration-300 ease-smooth lg:sticky lg:mt-0 lg:self-start"
          style={{ top: "calc(var(--header-offset) + 1.5rem)" }}
        >
          {product.isFeatured && <p className="mb-1 text-sm font-medium text-highlight">Pilihan toko</p>}
          <h1 className="text-[26px] leading-[1.15] font-semibold tracking-[-0.02em] sm:text-3xl">{product.name}</h1>
          <p className="mt-1 text-muted-foreground">{product.category.name}</p>

          <VariantSelector product={product} />

          <div className="mt-10 border-t">
            <InfoSection title="Deskripsi" defaultOpen>
              <p className="whitespace-pre-line">{product.description}</p>
            </InfoSection>
            <InfoSection title="Pengiriman & pembayaran">
              <ul className="list-disc space-y-1 pl-5 marker:text-foreground/40">
                <li>Dikirim dengan JNE, J&amp;T, atau SiCepat ke seluruh Indonesia.</li>
                <li>Ongkos kirim dihitung otomatis saat checkout sesuai alamat tujuan.</li>
                <li>Bayar dengan Virtual Account, QRIS, e-wallet, atau kartu.</li>
              </ul>
            </InfoSection>
            <InfoSection title="Pengembalian">
              <p>
                {/* Diambil dari teks kebijakan di config supaya selalu sama dengan halaman kebijakan. */}
                {siteConfig.returnPolicy.sections[0].items[0]}{" "}
                <Link href="/return-policy" className="link-underline text-foreground">
                  Lihat kebijakan pengembalian
                </Link>
              </p>
            </InfoSection>
            <InfoSection title="Detail produk">
              <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-1">
                <dt className="text-muted-foreground">Kategori</dt>
                <dd>{product.category.name}</dd>
                <dt className="text-muted-foreground">Berat</dt>
                <dd>{formatWeight(product.weightGram)} / pcs</dd>
              </dl>
            </InfoSection>
          </div>
        </div>
      </div>

      {related.length > 0 && (
        <Reveal className="pt-16 lg:pt-24">
          <ProductRail title="Kamu mungkin juga suka" titleId="related-title" products={related} />
        </Reveal>
      )}
    </div>
  );
}
