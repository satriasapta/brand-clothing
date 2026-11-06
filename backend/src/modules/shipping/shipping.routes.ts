import { Router } from 'express';
import { areasLimiter, ratesLimiter } from '../../middlewares/rate-limit';
import { validate } from '../../middlewares/validate';
import { getRatesHandler, searchAreasHandler } from './shipping.controller';
import { areaSearchQuerySchema, shippingRatesSchema } from './shipping.schema';

/** Dipasang di /api/v1/shipping */
export const shippingRouter = Router();

shippingRouter.get(
  '/areas',
  areasLimiter,
  validate({ query: areaSearchQuerySchema }),
  searchAreasHandler,
);
shippingRouter.post(
  '/rates',
  ratesLimiter,
  validate({ body: shippingRatesSchema }),
  getRatesHandler,
);
