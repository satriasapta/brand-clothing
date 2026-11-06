import { Router } from 'express';
import { validate } from '../../middlewares/validate';
import { getShippingSettingsHandler, updateShippingSettingsHandler } from './settings.controller';
import { updateShippingSettingsSchema } from './settings.schema';

/** Dipasang di /api/v1/admin/settings (sudah dijaga requireAdmin) */
export const settingsAdminRouter = Router();

settingsAdminRouter.get('/shipping', getShippingSettingsHandler);
settingsAdminRouter.patch(
  '/shipping',
  validate({ body: updateShippingSettingsSchema }),
  updateShippingSettingsHandler,
);
