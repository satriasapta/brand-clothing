import type { Request, Response } from 'express';
import { ok } from '../../lib/response';
import { getParam } from '../../middlewares/validate';
import type { UpdateCourierInput } from './couriers.schema';
import * as couriersService from './couriers.service';

export async function listCouriersHandler(_req: Request, res: Response): Promise<void> {
  ok(res, await couriersService.listCouriers());
}

export async function updateCourierHandler(req: Request, res: Response): Promise<void> {
  const { isActive } = req.body as UpdateCourierInput;
  ok(res, await couriersService.updateCourier(getParam(req, 'code'), isActive));
}
