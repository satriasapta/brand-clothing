import { z } from 'zod';
import { CUSTOMER_PASSWORD_MIN_LENGTH } from '../../config/constants';
import {
  emailSchema,
  idParamsSchema,
  nullablePostalCodeSchema,
  nullableText,
  paginationQuerySchema,
  phoneSchema,
} from '../../lib/common-schemas';

const nameSchema = z.string().trim().min(3, 'Nama minimal 3 karakter').max(100);

/** bcrypt hanya memakai 72 byte pertama, jadi panjang password dibatasi. */
const newPasswordSchema = z
  .string({ error: 'Password wajib diisi' })
  .min(CUSTOMER_PASSWORD_MIN_LENGTH, `Password minimal ${CUSTOMER_PASSWORD_MIN_LENGTH} karakter`)
  .max(72, 'Password maksimal 72 karakter');

const emptyToNull = (value: unknown) =>
  typeof value === 'string' && value.trim() === '' ? null : value;

/** Nomor HP opsional: string kosong / null = tidak diisi. */
const nullablePhoneSchema = z.preprocess(emptyToNull, phoneSchema.nullable().optional());

// ---------------------------------------------------------------
// Sesi
// ---------------------------------------------------------------

export const registerSchema = z.object({
  name: nameSchema,
  email: emailSchema,
  password: newPasswordSchema,
  phone: nullablePhoneSchema,
});

export const customerLoginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, 'Password wajib diisi').max(200),
});

export const updateProfileSchema = z.object({
  name: nameSchema,
  phone: nullablePhoneSchema,
});

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, 'Password saat ini wajib diisi').max(200),
  newPassword: newPasswordSchema,
});

// ---------------------------------------------------------------
// Buku alamat (aturan sama dengan `shipping` di POST /orders)
// ---------------------------------------------------------------

const addressFields = {
  label: nullableText(30),
  recipientName: nameSchema,
  phone: phoneSchema,
  address: z
    .string()
    .trim()
    .min(10, 'Alamat minimal 10 karakter')
    .max(300, 'Alamat maksimal 300 karakter'),
  areaId: nullableText(100),
  areaLabel: z.string().trim().min(3, 'Kecamatan/kota wajib diisi').max(200),
  postalCode: nullablePostalCodeSchema,
  city: nullableText(100),
  isDefault: z.boolean().optional(),
};

export const addressSchema = z
  .object(addressFields)
  .refine((data) => Boolean(data.areaId || data.postalCode), {
    message: 'Kecamatan wajib dipilih atau kode pos wajib diisi',
    path: ['areaId'],
  });

export const addressIdParamsSchema = idParamsSchema;

export const accountOrdersQuerySchema = paginationQuerySchema.extend({
  limit: z.coerce.number().int().min(1).max(50).default(10),
});

export type RegisterInput = z.output<typeof registerSchema>;
export type CustomerLoginInput = z.output<typeof customerLoginSchema>;
export type UpdateProfileInput = z.output<typeof updateProfileSchema>;
export type ChangePasswordInput = z.output<typeof changePasswordSchema>;
export type AddressInput = z.output<typeof addressSchema>;
export type AccountOrdersQuery = z.output<typeof accountOrdersQuerySchema>;
