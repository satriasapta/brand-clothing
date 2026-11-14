import type { Viewport } from "next";
import type { ReactNode } from "react";
import { Footer } from "@/components/shop/footer";
import { AnnouncementBar, Header } from "@/components/shop/header";
import { WhatsAppButton } from "@/components/shop/whatsapp-button";
import { CustomerSessionProvider } from "@/lib/account";
import { serverGet } from "@/lib/api-server";
import { getSessionCustomer } from "@/lib/session-server";
import type { Category } from "@/types/api";

// viewport-fit=cover: bar yang menempel di bawah layar bisa memberi ruang untuk garis home di iPhone.
export const viewport: Viewport = {
  themeColor: "#ffffff",
  viewportFit: "cover",
};

async function getCategories(): Promise<Category[]> {
  try {
    return await serverGet<Category[]>("/categories");
  } catch {
    // Navigasi tetap tampil walau API kategori gagal.
    return [];
  }
}

export default async function ShopLayout({ children }: { children: ReactNode }) {
  const [categories, customer] = await Promise.all([getCategories(), getSessionCustomer()]);

  return (
    <CustomerSessionProvider initialCustomer={customer}>
      <a href="#konten" className="skip-link">
        Lewati ke konten
      </a>
      <AnnouncementBar />
      <Header categories={categories} />
      <main id="konten" className="flex-1">
        {children}
      </main>
      <Footer categories={categories} />
      <WhatsAppButton />
    </CustomerSessionProvider>
  );
}
