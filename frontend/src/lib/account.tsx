"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { createContext, useCallback, useContext, type ReactNode } from "react";
import { api } from "./api-client";
import type { Customer } from "@/types/api";

// Sesi pembeli di sisi browser. Cookie `customer_token` bersifat httpOnly, jadi layout toko
// (server) yang membaca sesi lalu menitipkannya ke sini sebagai data awal.

export const accountKeys = {
  me: ["account", "me"] as const,
  addresses: ["account", "addresses"] as const,
  orders: (page: number) => ["account", "orders", page] as const,
};

const SessionSeedContext = createContext<Customer | null | undefined>(undefined);

export function CustomerSessionProvider({
  initialCustomer,
  children,
}: {
  initialCustomer: Customer | null;
  children: ReactNode;
}) {
  return <SessionSeedContext.Provider value={initialCustomer}>{children}</SessionSeedContext.Provider>;
}

export function useCustomer(): { customer: Customer | null; isLoading: boolean } {
  const seed = useContext(SessionSeedContext);
  const query = useQuery({
    queryKey: accountKeys.me,
    queryFn: async ({ signal }) =>
      (await api.get<{ customer: Customer | null }>("/account/me", { signal })).customer,
    initialData: seed,
    staleTime: 5 * 60_000,
  });
  return { customer: query.data ?? null, isLoading: query.isPending };
}

/** Dipanggil setelah login / daftar / ubah profil berhasil. */
export function useSetCustomer() {
  const queryClient = useQueryClient();
  return useCallback(
    (customer: Customer | null) => {
      queryClient.setQueryData(accountKeys.me, customer);
    },
    [queryClient],
  );
}

export function useLogout() {
  const queryClient = useQueryClient();
  const router = useRouter();
  return useCallback(async () => {
    await api.post("/account/logout");
    queryClient.setQueryData(accountKeys.me, null);
    // Data alamat & pesanan milik akun tidak boleh tertinggal di cache browser.
    queryClient.removeQueries({ queryKey: accountKeys.addresses });
    queryClient.removeQueries({ queryKey: ["account", "orders"] });
    router.replace("/");
    router.refresh();
  }, [queryClient, router]);
}
