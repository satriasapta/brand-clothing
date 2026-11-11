import Link from "next/link";
import { siteConfig, whatsappUrl } from "@/config/site";
import { buildCatalogHref } from "@/lib/catalog";
import type { Category } from "@/types/api";

function FooterColumn({ title, links }: { title: string; links: { href: string; label: string; external?: boolean }[] }) {
  return (
    <div>
      <h3 className="label-caps">{title}</h3>
      <ul className="mt-4 space-y-2.5 text-sm">
        {links.map((link) => (
          <li key={link.href}>
            {link.external ? (
              <a href={link.href} target="_blank" rel="noopener noreferrer" className="hover:underline hover:underline-offset-4">
                {link.label}
              </a>
            ) : (
              <Link href={link.href} className="hover:underline hover:underline-offset-4">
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
  const contact = siteConfig.contact;

  return (
    <footer className="mt-24 border-t border-foreground">
      <div className="container-shop grid gap-x-8 gap-y-10 py-12 sm:grid-cols-3 lg:grid-cols-12">
        <div className="sm:col-span-3 lg:col-span-5">
          <Link href="/" className="wordmark text-2xl">
            {siteConfig.name}
          </Link>
          <p className="mt-4 max-w-sm text-sm leading-6 text-muted-foreground">{siteConfig.description}</p>
          <p className="mt-4 text-sm leading-6 text-muted-foreground">
            {contact.hours}
            <br />
            <a href={`mailto:${contact.email}`} className="text-foreground hover:underline hover:underline-offset-4">
              {contact.email}
            </a>
          </p>
        </div>

        <div className="lg:col-span-2 lg:col-start-7">
          <FooterColumn
            title="Belanja"
            links={[
              { href: buildCatalogHref({}), label: "Semua produk" },
              ...categories.map((category) => ({
                href: buildCatalogHref({ category: category.slug }),
                label: category.name,
              })),
            ]}
          />
        </div>
        <div className="lg:col-span-2">
          <FooterColumn
            title="Bantuan"
            links={[
              { href: "/orders/lookup", label: "Cek pesanan" },
              { href: "/return-policy", label: "Pengembalian" },
              { href: "/contact", label: "Kontak" },
              ...(siteConfig.whatsappNumber
                ? [{ href: whatsappUrl(siteConfig.whatsapp.defaultMessage), label: "WhatsApp", external: true }]
                : []),
            ]}
          />
        </div>
        <div className="lg:col-span-2">
          <FooterColumn
            title="Akun"
            links={[
              { href: "/account", label: "Pesanan saya" },
              { href: "/account/addresses", label: "Alamat tersimpan" },
              { href: "/about", label: "Tentang kami" },
            ]}
          />
        </div>
      </div>

      <div className="border-t">
        <div className="container-shop flex flex-col gap-1 py-5 text-xs text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
          <p>
            © {year} {siteConfig.name}
          </p>
          <p>Indonesia · Harga dalam Rupiah (IDR)</p>
        </div>
      </div>
    </footer>
  );
}
