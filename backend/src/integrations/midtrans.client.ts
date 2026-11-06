import { createHash, timingSafeEqual } from 'node:crypto';
import { MIDTRANS_TIMEOUT_MS } from '../config/constants';
import { env } from '../config/env';

// =============================================================
// Midtrans Snap (mode redirect). Server key hanya dipakai di sini.
// =============================================================

const SNAP_BASE_URL = env.MIDTRANS_IS_PRODUCTION
  ? 'https://app.midtrans.com'
  : 'https://app.sandbox.midtrans.com';

export class MidtransError extends Error {
  readonly status?: number;

  constructor(message: string, status?: number) {
    super(message);
    this.name = 'MidtransError';
    this.status = status;
  }
}

export interface SnapItemDetail {
  id: string;
  price: number;
  quantity: number;
  name: string;
}

export interface SnapTransactionPayload {
  transaction_details: {
    order_id: string;
    gross_amount: number;
  };
  item_details: SnapItemDetail[];
  customer_details: {
    first_name: string;
    email: string;
    phone: string;
    shipping_address: {
      first_name: string;
      phone: string;
      address: string;
      city?: string;
      postal_code?: string;
      country_code: 'IDN';
    };
  };
  expiry: { unit: 'minutes'; duration: number };
  callbacks: { finish: string };
}

export interface SnapTransactionResult {
  token: string;
  redirectUrl: string;
}

interface SnapResponseBody {
  token?: string;
  redirect_url?: string;
  error_messages?: string[];
}

function authorizationHeader(): string {
  return `Basic ${Buffer.from(`${env.MIDTRANS_SERVER_KEY}:`).toString('base64')}`;
}

/** POST {SNAP_BASE}/snap/v1/transactions */
export async function createSnapTransaction(
  payload: SnapTransactionPayload,
): Promise<SnapTransactionResult> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), MIDTRANS_TIMEOUT_MS);

  try {
    const response = await fetch(`${SNAP_BASE_URL}/snap/v1/transactions`, {
      method: 'POST',
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
        Authorization: authorizationHeader(),
      },
      body: JSON.stringify(payload),
      signal: controller.signal,
    });

    const body = (await response.json().catch(() => null)) as SnapResponseBody | null;

    if (!response.ok || !body?.token || !body.redirect_url) {
      const reason = body?.error_messages?.join('; ') ?? response.statusText;
      throw new MidtransError(`HTTP ${response.status}: ${reason}`, response.status);
    }

    return { token: body.token, redirectUrl: body.redirect_url };
  } catch (err) {
    if (err instanceof MidtransError) throw err;
    if (controller.signal.aborted) {
      throw new MidtransError(`Timeout setelah ${MIDTRANS_TIMEOUT_MS} ms`);
    }
    throw new MidtransError(`Network error: ${(err as Error).message}`);
  } finally {
    clearTimeout(timer);
  }
}

/** sha512(order_id + status_code + gross_amount + server_key) dalam hex. */
export function computeSignature(orderId: string, statusCode: string, grossAmount: string): string {
  return createHash('sha512')
    .update(`${orderId}${statusCode}${grossAmount}${env.MIDTRANS_SERVER_KEY}`)
    .digest('hex');
}

/**
 * Verifikasi signature notifikasi Midtrans. `grossAmount` WAJIB string persis dari payload
 * (contoh "280000.00").
 */
export function verifySignature(input: {
  orderId: string;
  statusCode: string;
  grossAmount: string;
  signatureKey: string;
}): boolean {
  const expected = Buffer.from(
    computeSignature(input.orderId, input.statusCode, input.grossAmount),
    'utf8',
  );
  const received = Buffer.from(input.signatureKey, 'utf8');
  return expected.length === received.length && timingSafeEqual(expected, received);
}
