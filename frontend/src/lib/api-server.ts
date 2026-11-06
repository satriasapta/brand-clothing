import type { PaginationMeta } from "@/types/api";
import { ApiError, NETWORK_ERROR_MESSAGE, parseEnvelope } from "./api-client";

// Klien API untuk Server Component: langsung ke Express (API_INTERNAL_URL), tanpa cache.

const API_INTERNAL_URL = (process.env.API_INTERNAL_URL ?? "http://127.0.0.1:4000/api/v1").replace(
  /\/+$/,
  "",
);

interface ServerFetchOptions {
  /** Nilai cookie `admin_token` yang diteruskan ke API (halaman admin). */
  adminToken?: string;
}

async function serverRequest<T>(path: string, options: ServerFetchOptions = {}) {
  let response: Response;
  try {
    response = await fetch(`${API_INTERNAL_URL}${path}`, {
      cache: "no-store",
      headers: {
        Accept: "application/json",
        ...(options.adminToken ? { Cookie: `admin_token=${options.adminToken}` } : {}),
      },
    });
  } catch {
    throw new ApiError(503, "NETWORK_ERROR", NETWORK_ERROR_MESSAGE);
  }
  return parseEnvelope<T>(response);
}

export async function serverGet<T>(path: string, options?: ServerFetchOptions): Promise<T> {
  return (await serverRequest<T>(path, options)).data;
}

export async function serverGetPaginated<T>(
  path: string,
  options?: ServerFetchOptions,
): Promise<{ data: T[]; meta: PaginationMeta }> {
  const envelope = await serverRequest<T[]>(path, options);
  return { data: envelope.data, meta: envelope.meta as PaginationMeta };
}

export function isNotFound(error: unknown): boolean {
  return error instanceof ApiError && error.status === 404;
}
