"use client";

import { MutationCache, QueryCache, QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { ReactNode } from "react";
import { ApiError } from "./api-client";

let browserQueryClient: QueryClient | undefined;

/** Sesi admin habis / tidak valid → kembali ke halaman login. */
function handleUnauthorized(error: unknown) {
  if (
    typeof window !== "undefined" &&
    error instanceof ApiError &&
    error.code === "UNAUTHORIZED" &&
    window.location.pathname.startsWith("/admin") &&
    window.location.pathname !== "/admin/login"
  ) {
    // Muat ulang penuh agar cache data admin di browser ikut dibersihkan.
    window.location.replace(`${window.location.origin}/admin/login`);
  }
}

function makeQueryClient() {
  return new QueryClient({
    queryCache: new QueryCache({ onError: handleUnauthorized }),
    mutationCache: new MutationCache({ onError: handleUnauthorized }),
    defaultOptions: {
      queries: {
        staleTime: 30_000,
        refetchOnWindowFocus: false,
        // Error dari API (4xx/5xx) tidak dicoba ulang; hanya error jaringan.
        retry: (failureCount, error) => {
          if (error instanceof ApiError && error.status >= 400) return false;
          return failureCount < 2;
        },
      },
    },
  });
}

function getQueryClient() {
  // Server: client baru per render. Browser: satu client dipakai ulang.
  if (typeof window === "undefined") return makeQueryClient();
  browserQueryClient ??= makeQueryClient();
  return browserQueryClient;
}

export function QueryProvider({ children }: { children: ReactNode }) {
  return <QueryClientProvider client={getQueryClient()}>{children}</QueryClientProvider>;
}
