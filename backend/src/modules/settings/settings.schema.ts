import { z } from 'zod';

export const updateShippingSettingsSchema = z
  .object({
    flatShippingCost: z
      .number()
      .int('Tarif harus bilangan bulat')
      .min(0, 'Tarif minimal Rp0')
      .max(1_000_000, 'Tarif maksimal Rp1.000.000')
      .optional(),
    flatShippingEtd: z
      .string()
      .trim()
      .min(1, 'Estimasi wajib diisi')
      .max(30, 'Estimasi maksimal 30 karakter')
      .optional(),
  })
  .refine(
    (data) => data.flatShippingCost !== undefined || data.flatShippingEtd !== undefined,
    'Tidak ada data yang diubah',
  );

export type UpdateShippingSettingsInput = z.output<typeof updateShippingSettingsSchema>;
