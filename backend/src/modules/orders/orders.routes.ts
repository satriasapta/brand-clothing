import { Router } from 'express';
import { optionalCustomer } from '../../middlewares/customer-auth';
import { lookupLimiter, ordersLimiter } from '../../middlewares/rate-limit';
import { validate } from '../../middlewares/validate';
import {
  createOrderHandler,
  getAdminOrderHandler,
  getOrderTrackingHandler,
  getPublicOrderHandler,
  listAdminOrdersHandler,
  lookupOrderHandler,
  updateOrderStatusHandler,
  updateOrderTrackingHandler,
} from './orders.controller';
import {
  adminOrderIdParamsSchema,
  adminOrderListQuerySchema,
  createOrderSchema,
  lookupOrderSchema,
  orderNumberParamsSchema,
  orderTokenQuerySchema,
  updateOrderStatusSchema,
  updateTrackingSchema,
} from './orders.schema';

/** Dipasang di /api/v1/orders */
export const ordersPublicRouter = Router();

ordersPublicRouter.post(
  '/',
  ordersLimiter,
  optionalCustomer,
  validate({ body: createOrderSchema }),
  createOrderHandler,
);
ordersPublicRouter.post(
  '/lookup',
  lookupLimiter,
  validate({ body: lookupOrderSchema }),
  lookupOrderHandler,
);
ordersPublicRouter.get(
  '/:orderNumber',
  validate({ params: orderNumberParamsSchema, query: orderTokenQuerySchema }),
  getPublicOrderHandler,
);
ordersPublicRouter.get(
  '/:orderNumber/tracking',
  validate({ params: orderNumberParamsSchema, query: orderTokenQuerySchema }),
  getOrderTrackingHandler,
);

/** Dipasang di /api/v1/admin/orders (sudah dijaga requireAdmin) */
export const ordersAdminRouter = Router();

ordersAdminRouter.get('/', validate({ query: adminOrderListQuerySchema }), listAdminOrdersHandler);
ordersAdminRouter.get('/:id', validate({ params: adminOrderIdParamsSchema }), getAdminOrderHandler);
ordersAdminRouter.patch(
  '/:id/status',
  validate({ params: adminOrderIdParamsSchema, body: updateOrderStatusSchema }),
  updateOrderStatusHandler,
);
ordersAdminRouter.patch(
  '/:id/tracking',
  validate({ params: adminOrderIdParamsSchema, body: updateTrackingSchema }),
  updateOrderTrackingHandler,
);
