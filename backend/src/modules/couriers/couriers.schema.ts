import { z } from 'zod';

export const courierCodeParamsSchema = z.object({
  code: z.string().trim().toLowerCase().min(1).max(20),
});

export const updateCourierSchema = z.object({
  isActive: z.boolean({ error: 'isActive wajib berupa boolean' }),
});

export type UpdateCourierInput = z.output<typeof updateCourierSchema>;
