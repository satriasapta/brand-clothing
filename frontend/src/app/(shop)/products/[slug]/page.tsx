import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CreditCard, RotateCcw, Truck } from "lucide-react";
import { cache } from "react";
import { ProductGallery } from "@/components/shop/product-gallery";
import { VariantSelector } from "@/components/shop/variant-selector";
import { WhatsAppMessage } from "@/components/shop/whatsapp-button";
import { siteConfig } from "@/config/site";
import { isNotFound, serverGet } from "@/lib/api-server";
import { buildCatalogHref } from "@/lib/catalog";
import { formatWeight } from "@/lib/format";
import type { ProductDetail } from "@/types/api";

type Params = Promise<{ slug: string }>;

// Dideduplikasi antara generateMetadata & halaman dalam satu request.
const getProduct = cache(async (slug: string) =>
  serverGet<ProductDetail>(`/products/${encodeURIComponent(slug)}`),
);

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

  return (
    <div className="container-shop pt-4 pb-8 sm:pt-6">
      <WhatsAppMessage text={siteConfig.whatsapp.productMessage(product.name)} />

      <nav aria-label="Breadcrumb" className="text-sm text-muted-foreground">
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
          <li className="truncate text-foreground" aria-current="page">
            {product.name}
          </li>
        </ol>
      </nav>

      <div className="mt-6 grid gap-8 lg:grid-cols-[minmax(0,1fr)_400px] lg:gap-14 xl:grid-cols-[minmax(0,1fr)_440px]">
        <ProductGallery images={product.images} productName={product.name} />

        <div className="lg:sticky lg:top-32 lg:self-start">
          <h1 className="text-2xl leading-tight font-medium sm:text-[28px]">{product.name}</h1>
          <p className="mt-1 text-[15px] text-muted-foreground">{product.category.name}</p>

          <VariantSelector product={product} />

          <section className="mt-10 border-t pt-8" aria-labelledby="description-title">
            <h2 id="description-title" className="font-medium">
              Deskripsi Produk
            </h2>
            <p className="mt-3 text-[15px] leading-7 whitespace-pre-line text-foreground/85">{product.description}</p>
            <dl className="mt-6 grid grid-cols-2 gap-y-2 text-sm">
              <dt className="text-muted-foreground">Berat</dt>
              <dd>{formatWeight(product.weightGram)} / pcs</dd>
              <dt className="text-muted-foreground">Kategori</dt>
              <dd>{product.category.name}</dd>
            </dl>
          </section>

          <ul className="mt-8 space-y-4 border-t pt-8 text-sm">
            <li className="flex gap-3">
              <Truck className="size-5 shrink-0" strokeWidth={1.5} />
              <span>Dikirim ke seluruh Indonesia via JNE, J&amp;T, atau SiCepat. Ongkir dihitung saat checkout.</span>
            </li>
            <li className="flex gap-3">
              <CreditCard className="size-5 shrink-0" strokeWidth={1.5} />
              <span>Pembayaran aman melalui Midtrans: Virtual Account, QRIS, e-wallet, dan kartu.</span>
            </li>
            <li className="flex gap-3">
              <RotateCcw className="size-5 shrink-0" strokeWidth={1.5} />
              <span>
                Lihat{" "}
                <Link href="/return-policy" className="font-medium underline underline-offset-4">
                  kebijakan pengembalian
                </Link>
                .
              </span>
            </li>
          </ul>
        </div>
      </div>
    </div>
  );
}
