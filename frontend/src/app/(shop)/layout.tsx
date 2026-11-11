import type { ReactNode } from "react";
import { Footer } from "@/components/shop/footer";
import { AnnouncementBar, Header } from "@/components/shop/header";
import { WhatsAppButton } from "@/components/shop/whatsapp-button";
import { CustomerSessionProvider } from "@/lib/account";
import { serverGet } from "@/lib/api-server";
import { getSessionCustomer } from "@/lib/session-server";
import type { Category } from "@/types/api";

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
      <AnnouncementBar />
      <Header categories={categories} />
      <main className="flex-1">{children}</main>
      <Footer categories={categories} />
      <WhatsAppButton />
    </CustomerSessionProvider>
  );
}
