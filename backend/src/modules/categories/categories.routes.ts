import { Router } from 'express';
import { idParamsSchema } from '../../lib/common-schemas';
import { validate } from '../../middlewares/validate';
import {
  createCategoryHandler,
  deleteCategoryHandler,
  listAdminCategoriesHandler,
  listPublicCategoriesHandler,
  updateCategoryHandler,
} from './categories.controller';
import { createCategorySchema, updateCategorySchema } from './categories.schema';

/** Dipasang di /api/v1/categories */
export const categoriesPublicRouter = Router();

categoriesPublicRouter.get('/', listPublicCategoriesHandler);

/** Dipasang di /api/v1/admin/categories (sudah dijaga requireAdmin) */
export const categoriesAdminRouter = Router();

categoriesAdminRouter.get('/', listAdminCategoriesHandler);
categoriesAdminRouter.post('/', validate({ body: createCategorySchema }), createCategoryHandler);
categoriesAdminRouter.patch(
  '/:id',
  validate({ params: idParamsSchema, body: updateCategorySchema }),
  updateCategoryHandler,
);
categoriesAdminRouter.delete('/:id', validate({ params: idParamsSchema }), deleteCategoryHandler);
