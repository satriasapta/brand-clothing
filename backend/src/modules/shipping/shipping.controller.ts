import type { Request, Response } from 'express';
import { ok } from '../../lib/response';
import type { AreaSearchQuery, ShippingRatesInput } from './shipping.schema';
import * as shippingService from './shipping.service';

export async function searchAreasHandler(req: Request, res: Response): Promise<void> {
  const { q } = req.query as unknown as AreaSearchQuery;
  ok(res, await shippingService.searchAreas(q));
}

export async function getRatesHandler(req: Request, res: Response): Promise<void> {
  const body = req.body as ShippingRatesInput;
  ok(
    res,
    await shippingService.getShippingOptions({
      destinationAreaId: body.destinationAreaId,
      destinationPostalCode: body.destinationPostalCode,
      items: body.items,
    }),
  );
}
