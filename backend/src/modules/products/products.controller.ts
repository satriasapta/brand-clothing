import type { Request, Response } from 'express';
import { created, ok, paginated } from '../../lib/response';
import { getParam } from '../../middlewares/validate';
import * as imagesService from './product-images.service';
import * as variantsService from './product-variants.service';
import type {
  AdminProductListQuery,
  CreateProductInput,
  ProductListQuery,
  ReorderImagesInput,
  UpdateProductInput,
  UpdateVariantInput,
  VariantInput,
} from './products.schema';
import * as productsService from './products.service';

// ---------------------------------------------------------------
// Publik
// ---------------------------------------------------------------

export async function listPublicProductsHandler(req: Request, res: Response): Promise<void> {
  const query = req.query as unknown as ProductListQuery;
  paginated(res, await productsService.listPublicProducts(query));
}

export async function getPublicProductHandler(req: Request, res: Response): Promise<void> {
  ok(res, await productsService.getPublicProductBySlug(getParam(req, 'slug')));
}

// ---------------------------------------------------------------
// Admin — produk
// ---------------------------------------------------------------

export async function listAdminProductsHandler(req: Request, res: Response): Promise<void> {
  const query = req.query as unknown as AdminProductListQuery;
  paginated(res, await productsService.listAdminProducts(query));
}

export async function getAdminProductHandler(req: Request, res: Response): Promise<void> {
  ok(res, await productsService.getAdminProduct(getParam(req, 'id')));
}

export async function createProductHandler(req: Request, res: Response): Promise<void> {
  created(res, await productsService.createProduct(req.body as CreateProductInput));
}

export async function updateProductHandler(req: Request, res: Response): Promise<void> {
  ok(res, await productsService.updateProduct(getParam(req, 'id'), req.body as UpdateProductInput));
}

export async function deleteProductHandler(req: Request, res: Response): Promise<void> {
  await productsService.deleteProduct(getParam(req, 'id'));
  ok(res, null);
}

// ---------------------------------------------------------------
// Admin — varian
// ---------------------------------------------------------------

export async function createVariantHandler(req: Request, res: Response): Promise<void> {
  created(res, await variantsService.createVariant(getParam(req, 'id'), req.body as VariantInput));
}

export async function updateVariantHandler(req: Request, res: Response): Promise<void> {
  ok(
    res,
    await variantsService.updateVariant(getParam(req, 'variantId'), req.body as UpdateVariantInput),
  );
}

export async function deleteVariantHandler(req: Request, res: Response): Promise<void> {
  await variantsService.deleteVariant(getParam(req, 'variantId'));
  ok(res, null);
}

// ---------------------------------------------------------------
// Admin — gambar
// ---------------------------------------------------------------

export async function uploadImagesHandler(req: Request, res: Response): Promise<void> {
  const files = Array.isArray(req.files) ? req.files : [];
  created(res, await imagesService.addProductImages(getParam(req, 'id'), files));
}

export async function reorderImagesHandler(req: Request, res: Response): Promise<void> {
  const { imageIds } = req.body as ReorderImagesInput;
  ok(res, await imagesService.reorderProductImages(getParam(req, 'id'), imageIds));
}

export async function deleteImageHandler(req: Request, res: Response): Promise<void> {
  ok(res, await imagesService.deleteProductImage(getParam(req, 'imageId')));
}
