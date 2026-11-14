import Link from "next/link";
import { ChevronDown } from "lucide-react";
import { siteConfig, whatsappUrl } from "@/config/site";
import { buildCatalogHref } from "@/lib/catalog";
import type { Category } from "@/types/api";

interface FooterLink {
  href: string;
  label: string;
  external?: boolean;
}

function FooterLinks({ links }: { links: FooterLink[] }) {
  return (
    <ul className="text-[15px]">
      {links.map((link) => (
        <li key={link.href}>
          {link.external ? (
            <a
              href={link.href}
              target="_blank"
              rel="noopener noreferrer"
              className="flex min-h-11 items-center text-background/75 transition-colors hover:text-background sm:min-h-9"
            >
              {link.label}
            </a>
          ) : (
            <Link
              href={link.href}
              className="flex min-h-11 items-center text-background/75 transition-colors hover:text-background sm:min-h-9"
            >
              {link.label}
            </Link>
          )}
        </li>
      ))}
    </ul>
  );
}

export function Footer({ categories }: { categories: Category[] }) {
  const year = new Date().getFullYear();
  const contact = siteConfig.contact;

  const columns: { title: string; links: FooterLink[] }[] = [
    {
      title: "Belanja",
      links: [
        { href: buildCatalogHref({}), label: "Semua produk" },
        ...categories.map((category) => ({
          href: buildCatalogHref({ category: category.slug }),
          label: category.name,
        })),
        { href: buildCatalogHref({ featured: true }), label: "Pilihan toko" },
      ],
    },
    {
      title: "Bantuan",
      links: [
        { href: "/orders/lookup", label: "Cek pesanan" },
        { href: "/return-policy", label: "Pengembalian" },
        { href: "/contact", label: "Kontak" },
        ...(siteConfig.whatsappNumber
          ? [{ href: whatsappUrl(siteConfig.whatsapp.defaultMessage), label: "WhatsApp", external: true }]
          : []),
      ],
    },
    {
      title: "Akun",
      links: [
        { href: "/account", label: "Pesanan saya" },
        { href: "/account/addresses", label: "Alamat tersimpan" },
        { href: "/about", label: "Tentang kami" },
      ],
    },
  ];

  return (
    <footer className="mt-16 bg-foreground text-background lg:mt-24">
      <div className="container-shop grid gap-x-10 gap-y-8 pt-12 pb-10 lg:grid-cols-12 lg:pt-16 lg:pb-14">
        <div className="lg:col-span-5">
          <Link href="/" className="wordmark text-2xl sm:text-3xl">
            {siteConfig.name}
          </Link>
          <p className="mt-4 max-w-sm text-[15px] leading-6 text-background/75">{siteConfig.description}</p>
          <p className="mt-4 text-[15px] leading-6 text-background/75">
            {contact.hours}
            <br />
            <a href={`mailto:${contact.email}`} className="link-underline text-background">
              {contact.email}
            </a>
          </p>
        </div>

        {/* HP: tiap kelompok tautan dilipat supaya footer tidak panjang. */}
        <div className="border-t border-background/20 sm:hidden">
          {columns.map((column) => (
            <details key={column.title} className="disclosure border-b border-background/20">
              <summary>
                {column.title}
                <ChevronDown aria-hidden />
              </summary>
              <div className="pb-3">
                <FooterLinks links={column.links} />
              </div>
            </details>
          ))}
        </div>

        {/* Tablet & desktop: tiga kolom terbuka. */}
        <div className="hidden gap-x-8 sm:grid sm:grid-cols-3 lg:col-span-6 lg:col-start-7">
          {columns.map((column) => (
            <div key={column.title}>
              <h3 className="mb-2 font-medium">{column.title}</h3>
              <FooterLinks links={column.links} />
            </div>
          ))}
        </div>
      </div>

      <div className="border-t border-background/20">
        {/* Ruang ekstra di bawah agar baris terakhir tidak tertutup bar yang menempel di bawah layar. */}
        <div
          className="container-shop flex flex-col gap-1 pt-5 text-xs text-background/70 sm:flex-row sm:items-center sm:justify-between"
          style={{ paddingBottom: "calc(1.25rem + var(--bottom-bar-h, 0px) + env(safe-area-inset-bottom, 0px))" }}
        >
          <p>
            © {year} {siteConfig.name}
          </p>
          <p>Indonesia · Harga dalam Rupiah (IDR)</p>
        </div>
      </div>
    </footer>
  );
}
