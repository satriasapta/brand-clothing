import { OrderStatus } from '@prisma/client';
import { z } from 'zod';
import { COURIER_CODES } from '../../config/constants';
import {
  emailSchema,
  idParamsSchema,
  nullablePostalCodeSchema,
  nullableText,
  paginationQuerySchema,
} from '../../lib/common-schemas';
import { PHONE_REGEX, normalizePhone } from '../../utils/phone';
import { cartItemsSchema } from '../cart/cart.schema';

const phoneSchema = z
  .string({ error: 'Nomor HP wajib diisi' })
  .max(25, 'Nomor HP tidak valid')
  .transform(normalizePhone)
  .pipe(z.string().regex(PHONE_REGEX, 'Nomor HP tidak valid'));

// ---------------------------------------------------------------
// Publik
// ---------------------------------------------------------------

export const createOrderSchema = z.object({
  customer: z.object({
    name: z.string().trim().min(3, 'Nama minimal 3 karakter').max(100),
    phone: phoneSchema,
    email: emailSchema,
  }),
  shipping: z
    .object({
      address: z
        .string()
        .trim()
        .min(10, 'Alamat minimal 10 karakter')
        .max(300, 'Alamat maksimal 300 karakter'),
      areaId: nullableText(100),
      areaLabel: z.string().trim().min(3, 'Kecamatan/kota wajib diisi').max(200),
      postalCode: nullablePostalCodeSchema,
      city: nullableText(100),
      courierCode: z.string().trim().min(1, 'Kurir wajib dipilih').max(20),
      serviceCode: z.string().trim().min(1, 'Layanan kurir wajib dipilih').max(50),
    })
    .refine((data) => Boolean(data.areaId || data.postalCode), {
      message: 'Kecamatan wajib dipilih atau kode pos wajib diisi',
      path: ['areaId'],
    }),
  notes: nullableText(300),
  items: cartItemsSchema,
});

export const lookupOrderSchema = z.object({
  orderNumber: z.string().trim().toUpperCase().min(1, 'Nomor pesanan wajib diisi').max(50),
  phone: z.string().trim().min(1, 'Nomor HP wajib diisi').max(25),
});

export const orderNumberParamsSchema = z.object({
  orderNumber: z.string().trim().toUpperCase().min(1).max(50),
});

export const orderTokenQuerySchema = z.object({
  token: z.string().trim().max(100).optional(),
});

export type CreateOrderInput = z.output<typeof createOrderSchema>;
export type LookupOrderInput = z.output<typeof lookupOrderSchema>;
export type OrderTokenQuery = z.output<typeof orderTokenQuerySchema>;

// ---------------------------------------------------------------
// Admin
// ---------------------------------------------------------------

export const adminOrderListQuerySchema = paginationQuerySchema.extend({
  status: z.enum(OrderStatus).optional(),
  search: z.string().trim().max(100).optional(),
});

export const adminOrderIdParamsSchema = idParamsSchema;

export const updateOrderStatusSchema = z.object({
  // Semua status diterima di sini; status yang tidak boleh diset admin ditolak 422 di service.
  status: z.enum(OrderStatus, { error: 'Status tidak dikenal' }),
  note: nullableText(300),
});

export const updateTrackingSchema = z.object({
  courierCode: z.enum(COURIER_CODES, { error: 'Kurir harus jne, jnt, atau sicepat' }).optional(),
  trackingNumber: z
    .string({ error: 'Nomor resi wajib diisi' })
    .trim()
    .toUpperCase()
    .regex(/^[A-Z0-9]{5,50}$/, 'Nomor resi harus 5–50 karakter huruf/angka'),
});

export type AdminOrderListQuery = z.output<typeof adminOrderListQuerySchema>;
export type UpdateOrderStatusInput = z.output<typeof updateOrderStatusSchema>;
export type UpdateTrackingInput = z.output<typeof updateTrackingSchema>;
