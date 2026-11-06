import type { PaginationMeta } from "@/types/api";

// Klien API untuk Client Component: path relatif `/api/v1` (same-origin; dev lewat rewrites
// Next, production lewat Nginx). Membuka amplop `{ success, data, meta }` dan melempar ApiError.

export interface ApiErrorDetail {
  path?: string;
  message?: string;
  variantId?: string;
  available?: number;
}

export class ApiError extends Error {
  readonly status: number;
  readonly code: string;
  readonly details?: ApiErrorDetail[];

  constructor(status: number, code: string, message: string, details?: ApiErrorDetail[]) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

interface SuccessEnvelope<T> {
  success: true;
  data: T;
  meta?: PaginationMeta;
}

interface ErrorEnvelope {
  success: false;
  error: { code: string; message: string; details?: ApiErrorDetail[] };
}

type Envelope<T> = SuccessEnvelope<T> | ErrorEnvelope;

const API_BASE = "/api/v1";

export const NETWORK_ERROR_MESSAGE =
  "Tidak dapat terhubung ke server. Periksa koneksi internet Anda lalu coba lagi.";

/** Ubah respons fetch menjadi data atau ApiError (dipakai klien browser & server). */
export async function parseEnvelope<T>(response: Response): Promise<SuccessEnvelope<T>> {
  const body = (await response.json().catch(() => null)) as Envelope<T> | null;

  if (!response.ok || !body || body.success !== true) {
    const error = body && body.success === false ? body.error : undefined;
    throw new ApiError(
      response.status,
      error?.code ?? "INTERNAL_ERROR",
      error?.message ?? "Terjadi kesalahan, silakan coba lagi.",
      error?.details,
    );
  }
  return body;
}

interface RequestOptions {
  signal?: AbortSignal;
}

async function request<T>(
  method: string,
  path: string,
  body?: unknown,
  options: RequestOptions = {},
): Promise<SuccessEnvelope<T>> {
  const isFormData = typeof FormData !== "undefined" && body instanceof FormData;

  let response: Response;
  try {
    response = await fetch(`${API_BASE}${path}`, {
      method,
      credentials: "same-origin",
      headers: body === undefined || isFormData ? undefined : { "Content-Type": "application/json" },
      body: body === undefined ? undefined : isFormData ? body : JSON.stringify(body),
      signal: options.signal,
    });
  } catch (err) {
    if ((err as Error).name === "AbortError") throw err;
    throw new ApiError(0, "NETWORK_ERROR", NETWORK_ERROR_MESSAGE);
  }

  return parseEnvelope<T>(response);
}

export const api = {
  get: async <T>(path: string, options?: RequestOptions) =>
    (await request<T>("GET", path, undefined, options)).data,

  getPaginated: async <T>(path: string, options?: RequestOptions) => {
    const envelope = await request<T[]>("GET", path, undefined, options);
    return { data: envelope.data, meta: envelope.meta as PaginationMeta };
  },

  post: async <T>(path: string, body?: unknown, options?: RequestOptions) =>
    (await request<T>("POST", path, body ?? {}, options)).data,

  patch: async <T>(path: string, body: unknown, options?: RequestOptions) =>
    (await request<T>("PATCH", path, body, options)).data,

  delete: async <T>(path: string, options?: RequestOptions) =>
    (await request<T>("DELETE", path, undefined, options)).data,

  upload: async <T>(path: string, formData: FormData, options?: RequestOptions) =>
    (await request<T>("POST", path, formData, options)).data,
};

/** Pesan error yang aman ditampilkan ke pengguna. */
export function getErrorMessage(error: unknown, fallback = "Terjadi kesalahan, silakan coba lagi."): string {
  if (error instanceof ApiError) return error.message;
  return fallback;
}

/** Bangun query string dari objek, abaikan nilai kosong. */
export function toQueryString(params: Record<string, string | number | boolean | null | undefined>): string {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === null || value === "") continue;
    search.set(key, String(value));
  }
  const query = search.toString();
  return query ? `?${query}` : "";
}
