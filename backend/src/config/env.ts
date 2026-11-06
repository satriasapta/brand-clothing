import { config } from 'dotenv';
import { z } from 'zod';
import { COURIER_CODES, type CourierCode } from './constants';

config({ quiet: true });

const booleanString = z.enum(['true', 'false']).transform((value) => value === 'true');

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  PORT: z.coerce.number().int().positive().default(4000),
  APP_URL: z.url().transform((value) => value.replace(/\/+$/, '')),
  CORS_ORIGIN: z.string().trim().min(1),

  DATABASE_URL: z.string().min(1),

  JWT_SECRET: z.string().min(32, 'JWT_SECRET minimal 32 karakter'),
  JWT_EXPIRES_IN: z.string().trim().min(1).default('1d'),
  COOKIE_SECURE: booleanString.default(false),

  MIDTRANS_IS_PRODUCTION: booleanString.default(false),
  MIDTRANS_SERVER_KEY: z.string().trim().min(1),
  PAYMENT_EXPIRY_MINUTES: z.coerce.number().int().positive().default(1440),

  BITESHIP_BASE_URL: z
    .url()
    .default('https://api.biteship.com')
    .transform((value) => value.replace(/\/+$/, '')),
  BITESHIP_API_KEY: z.string().trim().min(1),
  BITESHIP_ORIGIN_AREA_ID: z.string().trim().min(1),
  BITESHIP_ORIGIN_POSTAL_CODE: z.string().trim().regex(/^\d{5}$/, 'Kode pos asal harus 5 digit'),
  BITESHIP_COURIERS: z
    .string()
    .default(COURIER_CODES.join(','))
    .transform((value) =>
      value
        .split(',')
        .map((code) => code.trim().toLowerCase())
        .filter(Boolean),
    )
    .pipe(z.array(z.enum(COURIER_CODES)).min(1)),
  BITESHIP_TIMEOUT_MS: z.coerce.number().int().positive().default(8000),

  RATES_CACHE_TTL_SECONDS: z.coerce.number().int().positive().default(86400),
  AREAS_CACHE_TTL_SECONDS: z.coerce.number().int().positive().default(86400),
  TRACKING_CACHE_TTL_SECONDS: z.coerce.number().int().positive().default(10800),

  FLAT_SHIPPING_COST_DEFAULT: z.coerce.number().int().min(0).default(25000),
  FLAT_SHIPPING_ETD_DEFAULT: z.string().trim().min(1).default('2-5 hari'),

  UPLOAD_DIR: z.string().trim().min(1).default('./uploads'),
  MAX_UPLOAD_MB: z.coerce.number().positive().default(2),

  // NOTE(scope): dokumentasi API (Swagger UI) atas permintaan pemilik proyek.
  // Kosong = aktif di development, nonaktif di production.
  API_DOCS_ENABLED: z.preprocess(
    (value) => (value === '' ? undefined : value),
    booleanString.optional(),
  ),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  // Logger belum tersedia di titik ini (logger bergantung pada env).
  console.error(`Konfigurasi environment tidak valid:\n${z.prettifyError(parsed.error)}`);
  process.exit(1);
}

export const env = parsed.data;

export const isProduction = env.NODE_ENV === 'production';

/** Swagger UI di /api/docs: default aktif kecuali production. */
export const apiDocsEnabled = env.API_DOCS_ENABLED ?? !isProduction;

/** Daftar kurir yang selalu diminta ke Biteship (filter kurir aktif dilakukan setelah cache). */
export const biteshipCouriers: readonly CourierCode[] = env.BITESHIP_COURIERS;
