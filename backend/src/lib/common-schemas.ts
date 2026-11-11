import { z } from 'zod';
import { PHONE_REGEX, normalizePhone } from '../utils/phone';
import { SLUG_REGEX } from '../utils/slug';

const emptyToUndefined = (value: unknown) =>
  value === null || (typeof value === 'string' && value.trim() === '') ? undefined : value;

const emptyToNull = (value: unknown) =>
  typeof value === 'string' && value.trim() === '' ? null : value;

export const paginationQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(12),
});

export const idParamsSchema = z.object({
  id: z.string().trim().min(1).max(50),
});

/** Query string "true" / "false" → boolean. */
export const booleanQuerySchema = z.enum(['true', 'false']).transform((value) => value === 'true');

export const slugSchema = z
  .string()
  .trim()
  .toLowerCase()
  .min(1)
  .max(160)
  .regex(SLUG_REGEX, 'Slug hanya boleh berisi huruf kecil, angka, dan tanda hubung');

/** Slug opsional: string kosong / null dianggap tidak diisi (akan dibuat otomatis dari nama). */
export const optionalSlugSchema = z.preprocess(emptyToUndefined, slugSchema.optional());

/** String opsional yang boleh null; string kosong diubah jadi null. */
export function nullableText(max: number) {
  return z.preprocess(emptyToNull, z.string().trim().max(max).nullable().optional());
}

export const emailSchema = z
  .string()
  .trim()
  .toLowerCase()
  .max(150)
  .pipe(z.email('Email tidak valid'));

/** Nomor HP → dinormalisasi ke 08xxxxxxxxxx lalu divalidasi. */
export const phoneSchema = z
  .string({ error: 'Nomor HP wajib diisi' })
  .max(25, 'Nomor HP tidak valid')
  .transform(normalizePhone)
  .pipe(z.string().regex(PHONE_REGEX, 'Nomor HP tidak valid'));

export const postalCodeSchema = z.string().trim().regex(/^\d{5}$/, 'Kode pos harus 5 digit');

export const nullablePostalCodeSchema = z.preprocess(
  emptyToNull,
  postalCodeSchema.nullable().optional(),
);
