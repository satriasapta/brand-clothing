import { z } from 'zod';
import { nullablePostalCodeSchema, nullableText } from '../../lib/common-schemas';
import { cartItemsSchema } from '../cart/cart.schema';

export const areaSearchQuerySchema = z.object({
  q: z
    .string({ error: 'Kata kunci wajib diisi' })
    .trim()
    .min(3, 'Kata kunci minimal 3 karakter')
    .max(50, 'Kata kunci maksimal 50 karakter'),
});

export const shippingRatesSchema = z
  .object({
    destinationAreaId: nullableText(100),
    destinationPostalCode: nullablePostalCodeSchema,
    items: cartItemsSchema,
  })
  .refine((data) => Boolean(data.destinationAreaId || data.destinationPostalCode), {
    message: 'Area tujuan atau kode pos wajib diisi',
    path: ['destinationAreaId'],
  });

export type AreaSearchQuery = z.output<typeof areaSearchQuerySchema>;
export type ShippingRatesInput = z.output<typeof shippingRatesSchema>;
