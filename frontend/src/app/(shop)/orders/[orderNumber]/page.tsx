import type { Metadata } from "next";
import Link from "next/link";
import { OrderStatusView } from "@/components/shop/order-status-view";
import { Button } from "@/components/ui/button";
import { toQueryString } from "@/lib/api-client";
import { isNotFound, serverGet } from "@/lib/api-server";
import type { OrderPublic } from "@/types/api";

type Params = Promise<{ orderNumber: string }>;
type SearchParams = Promise<Record<string, string | string[] | undefined>>;

export const metadata: Metadata = {
  title: "Status Pesanan",
  robots: { index: false, follow: false },
};

function OrderNotFound() {
  return (
    <div className="flex flex-col items-center py-16 text-center">
      <h1 className="heading-display text-5xl">Pesanan tidak ditemukan</h1>
      <p className="mt-4 max-w-md text-muted-foreground">
        Tautan pesanan tidak valid atau sudah tidak berlaku. Cek pesananmu dengan nomor pesanan dan nomor HP.
      </p>
      <Button asChild size="lg" className="mt-8">
        <Link href="/orders/lookup">Cek Pesanan</Link>
      </Button>
    </div>
  );
}

export default async function OrderStatusPage({
  params,
  searchParams,
}: {
  params: Params;
  searchParams: SearchParams;
}) {
  const { orderNumber } = await params;
  const rawToken = (await searchParams).token;
  const token = (Array.isArray(rawToken) ? rawToken[0] : rawToken)?.trim() ?? "";

  let order: OrderPublic | null = null;
  if (token) {
    try {
      order = await serverGet<OrderPublic>(`/orders/${encodeURIComponent(orderNumber)}${toQueryString({ token })}`);
    } catch (error) {
      if (!isNotFound(error)) throw error;
    }
  }

  return (
    <div className="container-shop max-w-[1100px] pt-8 pb-8 sm:pt-12">
      {order ? <OrderStatusView initialOrder={order} token={token} /> : <OrderNotFound />}
    </div>
  );
}
