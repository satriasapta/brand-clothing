import type { Metadata } from "next";
import { PageHeader } from "@/components/admin/admin-ui";
import { ShippingSettingsForm } from "@/components/admin/shipping-settings-form";

export const metadata: Metadata = { title: "Pengaturan Pengiriman" };

export default function ShippingSettingsPage() {
  return (
    <>
      <PageHeader title="Pengaturan Pengiriman" description="Atur kurir yang tersedia saat checkout dan tarif flat cadangan." />
      <ShippingSettingsForm />
    </>
  );
}
