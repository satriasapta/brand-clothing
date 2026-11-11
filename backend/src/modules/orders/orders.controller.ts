import type { Request, Response } from 'express';
import { created, ok, paginated } from '../../lib/response';
import { getParam } from '../../middlewares/validate';
import * as ordersAdminService from './orders-admin.service';
import type {
  AdminOrderListQuery,
  CreateOrderInput,
  LookupOrderInput,
  OrderTokenQuery,
  UpdateOrderStatusInput,
  UpdateTrackingInput,
} from './orders.schema';
import * as ordersService from './orders.service';

// ---------------------------------------------------------------
// Publik
// ---------------------------------------------------------------

export async function createOrderHandler(req: Request, res: Response): Promise<void> {
  // Pembeli yang login → pesanan tercatat di akunnya; tamu → customerId null.
  created(res, await ordersService.createOrder(req.body as CreateOrderInput, req.customer?.id ?? null));
}

export async function lookupOrderHandler(req: Request, res: Response): Promise<void> {
  ok(res, await ordersService.lookupOrder(req.body as LookupOrderInput));
}

export async function getPublicOrderHandler(req: Request, res: Response): Promise<void> {
  const { token } = req.query as unknown as OrderTokenQuery;
  ok(res, await ordersService.getPublicOrder(getParam(req, 'orderNumber'), token));
}

export async function getOrderTrackingHandler(req: Request, res: Response): Promise<void> {
  const { token } = req.query as unknown as OrderTokenQuery;
  ok(res, await ordersService.getOrderTracking(getParam(req, 'orderNumber'), token));
}

// ---------------------------------------------------------------
// Admin
// ---------------------------------------------------------------

export async function listAdminOrdersHandler(req: Request, res: Response): Promise<void> {
  const query = req.query as unknown as AdminOrderListQuery;
  paginated(res, await ordersAdminService.listAdminOrders(query));
}

export async function getAdminOrderHandler(req: Request, res: Response): Promise<void> {
  ok(res, await ordersAdminService.getAdminOrder(getParam(req, 'id')));
}

export async function updateOrderStatusHandler(req: Request, res: Response): Promise<void> {
  ok(
    res,
    await ordersAdminService.updateOrderStatus(getParam(req, 'id'), req.body as UpdateOrderStatusInput),
  );
}

export async function updateOrderTrackingHandler(req: Request, res: Response): Promise<void> {
  ok(
    res,
    await ordersAdminService.updateOrderTracking(getParam(req, 'id'), req.body as UpdateTrackingInput),
  );
}
