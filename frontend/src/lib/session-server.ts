import { cookies } from "next/headers";
import { cache } from "react";
import { serverGet } from "./api-server";
import type { Customer } from "@/types/api";

/**
 * Sesi pembeli untuk Server Component: cookie `customer_token` → GET /account/me.
 * Tanpa cookie tidak ada request ke API. Dideduplikasi per request (layout + halaman).
 */
export const getSessionCustomer = cache(async (): Promise<Customer | null> => {
  const token = (await cookies()).get("customer_token")?.value;
  if (!token) return null;

  try {
    const { customer } = await serverGet<{ customer: Customer | null }>("/account/me", { customerToken: token });
    return customer;
  } catch {
    // API tidak terjangkau → perlakukan sebagai tamu; toko tetap bisa dibuka.
    return null;
  }
});
