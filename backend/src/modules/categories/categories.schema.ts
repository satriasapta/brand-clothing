import { z } from 'zod';
import { optionalSlugSchema } from '../../lib/common-schemas';

const nameSchema = z.string().trim().min(2, 'Nama kategori minimal 2 karakter').max(50);
const sortOrderSchema = z.number().int().min(0).max(9999);

export const createCategorySchema = z.object({
  name: nameSchema,
  slug: optionalSlugSchema,
  sortOrder: sortOrderSchema.default(0),
});

export const updateCategorySchema = z.object({
  name: nameSchema.optional(),
  slug: optionalSlugSchema,
  sortOrder: sortOrderSchema.optional(),
});

export type CreateCategoryInput = z.output<typeof createCategorySchema>;
export type UpdateCategoryInput = z.output<typeof updateCategorySchema>;
