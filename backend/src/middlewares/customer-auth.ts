import type { Request, RequestHandler } from 'express';
import { CUSTOMER_COOKIE_NAME } from '../config/constants';
import { HttpError } from '../lib/http-error';
import { findCustomerById, verifyCustomerToken } from '../modules/account/account.service';
import type { AuthenticatedCustomer } from '../types/express';

async function resolveCustomer(req: Request): Promise<AuthenticatedCustomer | null> {
  const token: unknown = req.cookies?.[CUSTOMER_COOKIE_NAME];
  if (typeof token !== 'string' || token.length === 0) return null;

  const customerId = verifyCustomerToken(token);
  if (!customerId) return null;

  return findCustomerById(customerId);
}

/** Wajib login: verifikasi JWT di cookie `customer_token` → isi `req.customer`. */
export const requireCustomer: RequestHandler = async (req, _res, next) => {
  const customer = await resolveCustomer(req);
  if (!customer) {
    throw HttpError.unauthorized('Silakan masuk terlebih dahulu');
  }
  req.customer = customer;
  next();
};

/** Login opsional (checkout tamu tetap jalan): isi `req.customer` hanya jika sesi valid. */
export const optionalCustomer: RequestHandler = async (req, _res, next) => {
  const customer = await resolveCustomer(req);
  if (customer) req.customer = customer;
  next();
};
