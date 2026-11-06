import { Router } from 'express';
import { validate } from '../../middlewares/validate';
import { validateCartHandler } from './cart.controller';
import { cartValidateSchema } from './cart.schema';

/** Dipasang di /api/v1/cart */
export const cartRouter = Router();

cartRouter.post('/validate', validate({ body: cartValidateSchema }), validateCartHandler);
