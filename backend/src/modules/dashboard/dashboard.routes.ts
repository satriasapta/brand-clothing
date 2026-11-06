import { Router } from 'express';
import { validate } from '../../middlewares/validate';
import { getDashboardSummaryHandler } from './dashboard.controller';
import { dashboardSummaryQuerySchema } from './dashboard.schema';

/** Dipasang di /api/v1/admin/dashboard (sudah dijaga requireAdmin) */
export const dashboardAdminRouter = Router();

dashboardAdminRouter.get(
  '/summary',
  validate({ query: dashboardSummaryQuerySchema }),
  getDashboardSummaryHandler,
);
