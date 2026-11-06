import { z } from 'zod';
import {
  booleanQuerySchema,
  nullableText,
  optionalSlugSchema,
  paginationQuerySchema,
} from '../../lib/common-schemas';

// ---------------------------------------------------------------
// Publik
// ---------------------------------------------------------------

export const productListQuerySchema = paginationQuerySchema.extend({
  category: z.string().trim().max(160).optional(),
  search: z.string().trim().max(100).optional(),
  featured: booleanQuerySchema.optional(),
  sort: z.enum(['newest', 'price_asc', 'price_desc']).default('newest'),
});

export const productSlugParamsSchema = z.object({
  slug: z.string().trim().min(1).max(160),
});

export type ProductListQuery = z.output<typeof productListQuerySchema>;

// ---------------------------------------------------------------
// Admin
// ---------------------------------------------------------------

const priceSchema = z
  .number()
  .int('Harga harus bilangan bulat')
  .min(1000, 'Harga minimal Rp1.000')
  .max(100_000_000, 'Harga maksimal Rp100.000.000');

const sizeSchema = z.string().trim().min(1, 'Ukuran wajib diisi').max(30);
const colorSchema = z.string().trim().min(1, 'Warna wajib diisi').max(30);
const stockSchema = z.number().int('Stok harus bilangan bulat').min(0).max(100_000);
const skuSchema = nullableText(50);
const priceOverrideSchema = priceSchema.nullable().optional();

export const variantInputSchema = z.object({
  size: sizeSchema,
  color: colorSchema,
  sku: skuSchema,
  stock: stockSchema,
  priceOverride: priceOverrideSchema,
  isActive: z.boolean().default(true),
});

export const updateVariantSchema = z.object({
  size: sizeSchema.optional(),
  color: colorSchema.optional(),
  sku: skuSchema,
  stock: stockSchema.optional(),
  priceOverride: priceOverrideSchema,
  isActive: z.boolean().optional(),
});

const productFields = {
  name: z.string().trim().min(3, 'Nama produk minimal 3 karakter').max(150),
  slug: optionalSlugSchema,
  categoryId: z.string().trim().min(1, 'Kategori wajib dipilih').max(50),
  description: z.string().trim().min(1, 'Deskripsi wajib diisi').max(5000),
  price: priceSchema,
  weightGram: z
    .number()
    .int('Berat harus bilangan bulat (gram)')
    .min(1, 'Berat minimal 1 gram')
    .max(30_000, 'Berat maksimal 30.000 gram'),
};

export const createProductSchema = z
  .object({
    ...productFields,
    isFeatured: z.boolean().default(false),
    isActive: z.boolean().default(true),
    variants: z.array(variantInputSchema).min(1, 'Minimal 1 varian').max(100),
  })
  .superRefine((data, ctx) => {
    const combinations = new Set<string>();
    const skus = new Set<string>();
    data.variants.forEach((variant, index) => {
      const combination = `${variant.size.toLowerCase()}|${variant.color.toLowerCase()}`;
      if (combinations.has(combination)) {
        ctx.addIssue({
          code: 'custom',
          path: ['variants', index, 'color'],
          message: 'Kombinasi ukuran dan warna duplikat',
        });
      }
      combinations.add(combination);

      if (variant.sku) {
        if (skus.has(variant.sku)) {
          ctx.addIssue({
            code: 'custom',
            path: ['variants', index, 'sku'],
            message: 'SKU duplikat',
          });
        }
        skus.add(variant.sku);
      }
    });
  });

export const updateProductSchema = z.object({
  name: productFields.name.optional(),
  slug: productFields.slug,
  categoryId: productFields.categoryId.optional(),
  description: productFields.description.optional(),
  price: productFields.price.optional(),
  weightGram: productFields.weightGram.optional(),
  isFeatured: z.boolean().optional(),
  isActive: z.boolean().optional(),
});

export const adminProductListQuerySchema = paginationQuerySchema.extend({
  search: z.string().trim().max(100).optional(),
  categoryId: z.string().trim().max(50).optional(),
  isActive: booleanQuerySchema.optional(),
});

export const variantIdParamsSchema = z.object({
  variantId: z.string().trim().min(1).max(50),
});

export const imageIdParamsSchema = z.object({
  imageId: z.string().trim().min(1).max(50),
});

export const reorderImagesSchema = z.object({
  imageIds: z
    .array(z.string().trim().min(1).max(50))
    .min(1)
    .max(200)
    .refine((ids) => new Set(ids).size === ids.length, 'Daftar gambar berisi id duplikat'),
});

export type CreateProductInput = z.output<typeof createProductSchema>;
export type UpdateProductInput = z.output<typeof updateProductSchema>;
export type VariantInput = z.output<typeof variantInputSchema>;
export type UpdateVariantInput = z.output<typeof updateVariantSchema>;
export type AdminProductListQuery = z.output<typeof adminProductListQuerySchema>;
export type ReorderImagesInput = z.output<typeof reorderImagesSchema>;
