import type { Metadata } from "next";
import { Suspense } from "react";
import { PageHeader } from "@/components/admin/admin-ui";
import { OrderTable } from "@/components/admin/order-table";
import { Skeleton } from "@/components/ui/skeleton";

export const metadata: Metadata = { title: "Pesanan" };

export default function AdminOrdersPage() {
  return (
    <>
      <PageHeader title="Pesanan" description="Proses pesanan, input nomor resi, dan pantau pembayaran." />
      <Suspense fallback={<Skeleton className="h-96 w-full rounded-xl" />}>
        <OrderTable />
      </Suspense>
    </>
  );
}
