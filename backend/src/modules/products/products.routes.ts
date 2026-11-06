import { Router } from 'express';
import { idParamsSchema } from '../../lib/common-schemas';
import { uploadProductImages } from '../../middlewares/upload';
import { validate } from '../../middlewares/validate';
import {
  createProductHandler,
  createVariantHandler,
  deleteImageHandler,
  deleteProductHandler,
  deleteVariantHandler,
  getAdminProductHandler,
  getPublicProductHandler,
  listAdminProductsHandler,
  listPublicProductsHandler,
  reorderImagesHandler,
  updateProductHandler,
  updateVariantHandler,
  uploadImagesHandler,
} from './products.controller';
import {
  adminProductListQuerySchema,
  createProductSchema,
  imageIdParamsSchema,
  productListQuerySchema,
  productSlugParamsSchema,
  reorderImagesSchema,
  updateProductSchema,
  updateVariantSchema,
  variantIdParamsSchema,
  variantInputSchema,
} from './products.schema';

/** Dipasang di /api/v1/products */
export const productsPublicRouter = Router();

productsPublicRouter.get(
  '/',
  validate({ query: productListQuerySchema }),
  listPublicProductsHandler,
);
productsPublicRouter.get(
  '/:slug',
  validate({ params: productSlugParamsSchema }),
  getPublicProductHandler,
);

/**
 * Dipasang di /api/v1/admin (sudah dijaga requireAdmin).
 * Path lengkap: /products, /variants, /images.
 */
export const productsAdminRouter = Router();

// Produk
productsAdminRouter.get(
  '/products',
  validate({ query: adminProductListQuerySchema }),
  listAdminProductsHandler,
);
productsAdminRouter.get('/products/:id', validate({ params: idParamsSchema }), getAdminProductHandler);
productsAdminRouter.post('/products', validate({ body: createProductSchema }), createProductHandler);
productsAdminRouter.patch(
  '/products/:id',
  validate({ params: idParamsSchema, body: updateProductSchema }),
  updateProductHandler,
);
productsAdminRouter.delete(
  '/products/:id',
  validate({ params: idParamsSchema }),
  deleteProductHandler,
);

// Varian
productsAdminRouter.post(
  '/products/:id/variants',
  validate({ params: idParamsSchema, body: variantInputSchema }),
  createVariantHandler,
);
productsAdminRouter.patch(
  '/variants/:variantId',
  validate({ params: variantIdParamsSchema, body: updateVariantSchema }),
  updateVariantHandler,
);
productsAdminRouter.delete(
  '/variants/:variantId',
  validate({ params: variantIdParamsSchema }),
  deleteVariantHandler,
);

// Gambar
productsAdminRouter.post(
  '/products/:id/images',
  validate({ params: idParamsSchema }),
  uploadProductImages,
  uploadImagesHandler,
);
productsAdminRouter.patch(
  '/products/:id/images/order',
  validate({ params: idParamsSchema, body: reorderImagesSchema }),
  reorderImagesHandler,
);
productsAdminRouter.delete(
  '/images/:imageId',
  validate({ params: imageIdParamsSchema }),
  deleteImageHandler,
);
