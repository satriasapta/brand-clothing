import { rateLimit } from 'express-rate-limit';
import { HttpError } from '../lib/http-error';

const MINUTE_MS = 60 * 1000;

function createLimiter(windowMs: number, limit: number, skipSuccessfulRequests = false) {
  return rateLimit({
    windowMs,
    limit,
    skipSuccessfulRequests,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    handler: (_req, _res, next) => {
      next(
        new HttpError(429, 'RATE_LIMITED', 'Terlalu banyak permintaan, coba lagi beberapa saat lagi'),
      );
    },
  });
}

/** Login admin: 5x / 15 menit per IP (hanya percobaan gagal yang dihitung). */
export const loginLimiter = createLimiter(15 * MINUTE_MS, 5, true);

/** GET /shipping/areas: 60x / menit per IP. */
export const areasLimiter = createLimiter(MINUTE_MS, 60);

/** POST /shipping/rates: 30x / menit per IP. */
export const ratesLimiter = createLimiter(MINUTE_MS, 30);

/** POST /orders: 10x / menit per IP. */
export const ordersLimiter = createLimiter(MINUTE_MS, 10);

/** POST /orders/lookup: 10x / menit per IP. */
export const lookupLimiter = createLimiter(MINUTE_MS, 10);

/** Login pelanggan: 10x / 15 menit per IP (hanya percobaan gagal yang dihitung). */
export const customerLoginLimiter = createLimiter(15 * MINUTE_MS, 10, true);

/** Registrasi pelanggan: 10x / jam per IP. */
export const registerLimiter = createLimiter(60 * MINUTE_MS, 10);
