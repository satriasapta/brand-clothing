import type { Request, Response } from 'express';
import { created, ok } from '../../lib/response';
import { getParam } from '../../middlewares/validate';
import type { CreateCategoryInput, UpdateCategoryInput } from './categories.schema';
import * as categoriesService from './categories.service';

export async function listPublicCategoriesHandler(_req: Request, res: Response): Promise<void> {
  ok(res, await categoriesService.listPublicCategories());
}

export async function listAdminCategoriesHandler(_req: Request, res: Response): Promise<void> {
  ok(res, await categoriesService.listAdminCategories());
}

export async function createCategoryHandler(req: Request, res: Response): Promise<void> {
  created(res, await categoriesService.createCategory(req.body as CreateCategoryInput));
}

export async function updateCategoryHandler(req: Request, res: Response): Promise<void> {
  ok(
    res,
    await categoriesService.updateCategory(getParam(req, 'id'), req.body as UpdateCategoryInput),
  );
}

export async function deleteCategoryHandler(req: Request, res: Response): Promise<void> {
  await categoriesService.deleteCategory(getParam(req, 'id'));
  ok(res, null);
}
