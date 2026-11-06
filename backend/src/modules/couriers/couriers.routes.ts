import { Router } from 'express';
import { validate } from '../../middlewares/validate';
import { listCouriersHandler, updateCourierHandler } from './couriers.controller';
import { courierCodeParamsSchema, updateCourierSchema } from './couriers.schema';

/** Dipasang di /api/v1/admin/couriers (sudah dijaga requireAdmin) */
export const couriersAdminRouter = Router();

couriersAdminRouter.get('/', listCouriersHandler);
couriersAdminRouter.patch(
  '/:code',
  validate({ params: courierCodeParamsSchema, body: updateCourierSchema }),
  updateCourierHandler,
);
