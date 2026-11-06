import { z } from 'zod';

export const cartItemSchema = z.object({
  variantId: z.string().trim().min(1, 'Varian wajib diisi').max(50),
  quantity: z
    .number()
    .int('Jumlah harus bilangan bulat')
    .min(1, 'Jumlah minimal 1')
    .max(99, 'Jumlah maksimal 99'),
});

/** Dipakai ulang oleh /cart/validate, /shipping/rates, dan /orders. */
export const cartItemsSchema = z
  .array(cartItemSchema)
  .min(1, 'Keranjang kosong')
  .max(50, 'Maksimal 50 item dalam keranjang')
  .superRefine((items, ctx) => {
    const seen = new Set<string>();
    items.forEach((item, index) => {
      if (seen.has(item.variantId)) {
        ctx.addIssue({
          code: 'custom',
          path: [index, 'variantId'],
          message: 'Varian duplikat, gabungkan jumlahnya',
        });
      }
      seen.add(item.variantId);
    });
  });

export const cartValidateSchema = z.object({
  items: cartItemsSchema,
});

export type CartItemInput = z.output<typeof cartItemSchema>;
export type CartValidateInput = z.output<typeof cartValidateSchema>;
