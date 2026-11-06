import { env } from '../config/env';

// =============================================================
// Biteship (paket Starter). HANYA 3 endpoint yang boleh dipanggil:
//   GET  /v1/maps/areas
//   POST /v1/rates/couriers
//   GET  /v1/trackings/{waybill_id}/couriers/{courier_code}
// Endpoint lain (orders, draft orders, label, webhook) DILARANG.
// =============================================================

export class BiteshipError extends Error {
  readonly status?: number;

  constructor(message: string, status?: number) {
    super(message);
    this.name = 'BiteshipError';
    this.status = status;
  }
}

interface BiteshipBaseResponse {
  success?: boolean;
  error?: string;
  message?: string;
}

export interface BiteshipArea {
  id: string;
  name: string;
  country_name?: string;
  administrative_division_level_1_name?: string;
  administrative_division_level_2_name?: string;
  administrative_division_level_3_name?: string;
  postal_code?: number | string | null;
}

interface BiteshipAreasResponse extends BiteshipBaseResponse {
  areas?: BiteshipArea[];
}

export interface BiteshipPricing {
  courier_code: string;
  courier_name: string;
  courier_service_code: string;
  courier_service_name: string;
  description?: string | null;
  duration?: string | null;
  shipment_duration_range?: string | null;
  shipment_duration_unit?: string | null;
  price: number;
}

interface BiteshipRatesResponse extends BiteshipBaseResponse {
  pricing?: BiteshipPricing[];
}

export interface BiteshipRatesItem {
  name: string;
  value: number;
  weight: number;
  quantity: number;
}

export interface BiteshipRatesRequest {
  origin_area_id?: string;
  destination_area_id?: string;
  origin_postal_code?: number;
  destination_postal_code?: number;
  couriers: string;
  items: BiteshipRatesItem[];
}

export interface BiteshipTrackingHistory {
  note?: string | null;
  status?: string | null;
  updated_at?: string | null;
}

export interface BiteshipTrackingResponse extends BiteshipBaseResponse {
  waybill_id?: string;
  status?: string | null;
  link?: string | null;
  history?: BiteshipTrackingHistory[];
}

async function biteshipRequest<T extends BiteshipBaseResponse>(
  path: string,
  init: { method: 'GET' | 'POST'; body?: unknown },
): Promise<T> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), env.BITESHIP_TIMEOUT_MS);

  try {
    const response = await fetch(`${env.BITESHIP_BASE_URL}${path}`, {
      method: init.method,
      headers: {
        Authorization: env.BITESHIP_API_KEY,
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: init.body === undefined ? undefined : JSON.stringify(init.body),
      signal: controller.signal,
    });

    const body = (await response.json().catch(() => null)) as T | null;

    if (!response.ok) {
      const reason = body?.error ?? body?.message ?? response.statusText;
      throw new BiteshipError(`HTTP ${response.status}: ${reason}`, response.status);
    }
    if (!body || body.success === false) {
      throw new BiteshipError(`success=false: ${body?.error ?? body?.message ?? 'respons kosong'}`);
    }
    return body;
  } catch (err) {
    if (err instanceof BiteshipError) throw err;
    if (controller.signal.aborted) {
      throw new BiteshipError(`Timeout setelah ${env.BITESHIP_TIMEOUT_MS} ms`);
    }
    throw new BiteshipError(`Network error: ${(err as Error).message}`);
  } finally {
    clearTimeout(timer);
  }
}

/** GET /v1/maps/areas?countries=ID&input={q}&type=single */
export async function searchAreas(input: string): Promise<BiteshipArea[]> {
  const params = new URLSearchParams({ countries: 'ID', input, type: 'single' });
  const body = await biteshipRequest<BiteshipAreasResponse>(`/v1/maps/areas?${params.toString()}`, {
    method: 'GET',
  });
  return body.areas ?? [];
}

/** POST /v1/rates/couriers */
export async function getRates(payload: BiteshipRatesRequest): Promise<BiteshipPricing[]> {
  const body = await biteshipRequest<BiteshipRatesResponse>('/v1/rates/couriers', {
    method: 'POST',
    body: payload,
  });
  return body.pricing ?? [];
}

/** GET /v1/trackings/{waybill_id}/couriers/{courier_code} (Public Tracking) */
export async function trackWaybill(
  waybillId: string,
  courierCode: string,
): Promise<BiteshipTrackingResponse> {
  return biteshipRequest<BiteshipTrackingResponse>(
    `/v1/trackings/${encodeURIComponent(waybillId)}/couriers/${encodeURIComponent(courierCode)}`,
    { method: 'GET' },
  );
}
