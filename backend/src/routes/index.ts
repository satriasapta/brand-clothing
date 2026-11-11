import { Router, type Request, type Response } from 'express';
import { HttpError } from '../lib/http-error';
import { logger } from '../lib/logger';
import { prisma } from '../lib/prisma';
import { ok } from '../lib/response';
import { requireAdmin } from '../middlewares/require-admin';
import { accountRouter } from '../modules/account/account.routes';
import { authRouter } from '../modules/auth/auth.routes';
import { cartRouter } from '../modules/cart/cart.routes';
import { categoriesAdminRouter, categoriesPublicRouter } from '../modules/categories/categories.routes';
import { couriersAdminRouter } from '../modules/couriers/couriers.routes';
import { dashboardAdminRouter } from '../modules/dashboard/dashboard.routes';
import { ordersAdminRouter, ordersPublicRouter } from '../modules/orders/orders.routes';
import { paymentsRouter } from '../modules/payments/payments.routes';
import { productsAdminRouter, productsPublicRouter } from '../modules/products/products.routes';
import { settingsAdminRouter } from '../modules/settings/settings.routes';
import { shippingRouter } from '../modules/shipping/shipping.routes';

async function healthHandler(_req: Request, res: Response): Promise<void> {
  try {
    await prisma.$queryRaw`SELECT 1`;
  } catch (err) {
    logger.error({ err }, 'Health check: database tidak dapat diakses');
    throw new HttpError(503, 'INTERNAL_ERROR', 'Database tidak dapat diakses');
  }
  ok(res, { status: 'ok', db: 'ok', time: new Date().toISOString() });
}

// ---------------------------------------------------------------
// Admin: /api/v1/admin/*
// ---------------------------------------------------------------

const adminRouter = Router();

// Login/logout tanpa cookie; /auth/me dijaga di dalam authRouter.
adminRouter.use('/auth', authRouter);

// Semua route admin di bawah ini wajib cookie admin_token.
adminRouter.use(requireAdmin);
adminRouter.use('/dashboard', dashboardAdminRouter);
adminRouter.use('/categories', categoriesAdminRouter);
adminRouter.use('/couriers', couriersAdminRouter);
adminRouter.use('/settings', settingsAdminRouter);
adminRouter.use('/orders', ordersAdminRouter);
adminRouter.use(productsAdminRouter); // /products, /variants, /images

// ---------------------------------------------------------------
// API: /api/v1/*
// ---------------------------------------------------------------

export const apiRouter = Router();

apiRouter.get('/health', healthHandler);
apiRouter.use('/categories', categoriesPublicRouter);
apiRouter.use('/products', productsPublicRouter);
apiRouter.use('/cart', cartRouter);
apiRouter.use('/shipping', shippingRouter);
apiRouter.use('/orders', ordersPublicRouter);
apiRouter.use('/payments', paymentsRouter);
apiRouter.use('/account', accountRouter);
apiRouter.use('/admin', adminRouter);
