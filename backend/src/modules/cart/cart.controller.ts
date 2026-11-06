import type { Request, Response } from 'express';
import { ok } from '../../lib/response';
import type { CartValidateInput } from './cart.schema';
import { resolveCart } from './cart.service';

export async function validateCartHandler(req: Request, res: Response): Promise<void> {
  const { items } = req.body as CartValidateInput;
  const cart = await resolveCart(items);

  ok(res, {
    items: cart.items.map(({ sku: _sku, ...line }) => line),
    subtotal: cart.subtotal,
    totalWeightGram: cart.totalWeightGram,
    isValid: cart.isValid,
  });
}
