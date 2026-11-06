import Link from "next/link";
import { siteConfig, whatsappUrl } from "@/config/site";
import { buildCatalogHref } from "@/lib/catalog";
import type { Category } from "@/types/api";

function FooterColumn({ title, links }: { title: string; links: { href: string; label: string; external?: boolean }[] }) {
  return (
    <div>
      <h3 className="text-[15px] font-medium">{title}</h3>
      <ul className="mt-4 space-y-3 text-sm text-muted-foreground">
        {links.map((link) => (
          <li key={link.href}>
            {link.external ? (
              <a href={link.href} target="_blank" rel="noopener noreferrer" className="hover:text-foreground">
                {link.label}
              </a>
            ) : (
              <Link href={link.href} className="hover:text-foreground">
                {link.label}
              </Link>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}

export function Footer({ categories }: { categories: Category[] }) {
  const year = new Date().getFullYear();

  return (
    <footer className="mt-24 border-t">
      <div className="container-shop grid gap-10 py-12 sm:grid-cols-2 lg:grid-cols-[2fr_1fr_1fr_1fr]">
        <div className="max-w-sm">
          <Link href="/" className="font-display text-3xl uppercase tracking-tight">
            {siteConfig.name}
          </Link>
          <p className="mt-4 text-sm leading-6 text-muted-foreground">{siteConfig.description}</p>
        </div>
        <FooterColumn
          title="Belanja"
          links={[
            { href: buildCatalogHref({}), label: "Semua Produk" },
            ...categories.map((category) => ({
              href: buildCatalogHref({ category: category.slug }),
              label: category.name,
            })),
          ]}
        />
        <FooterColumn
          title="Bantuan"
          links={[
            { href: "/orders/lookup", label: "Cek Pesanan" },
            { href: "/return-policy", label: "Kebijakan Pengembalian" },
            { href: "/contact", label: "Kontak" },
            ...(siteConfig.whatsappNumber
              ? [{ href: whatsappUrl(siteConfig.whatsapp.defaultMessage), label: "WhatsApp", external: true }]
              : []),
          ]}
        />
        <FooterColumn title="Tentang" links={[{ href: "/about", label: "Tentang Kami" }]} />
      </div>
      <div className="border-t">
        <div className="container-shop flex flex-col gap-2 py-6 text-xs text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
          <p>
            © {year} {siteConfig.name}. Seluruh hak cipta dilindungi.
          </p>
          <p>Indonesia · Harga dalam Rupiah (IDR)</p>
        </div>
      </div>
    </footer>
  );
}
