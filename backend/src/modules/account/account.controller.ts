import type { CookieOptions, Request, Response } from 'express';
import { CUSTOMER_COOKIE_MAX_AGE_MS, CUSTOMER_COOKIE_NAME } from '../../config/constants';
import { env } from '../../config/env';
import { HttpError } from '../../lib/http-error';
import { created, ok, paginated } from '../../lib/response';
import { getParam } from '../../middlewares/validate';
import type { AuthenticatedCustomer } from '../../types/express';
import type {
  AccountOrdersQuery,
  AddressInput,
  ChangePasswordInput,
  CustomerLoginInput,
  RegisterInput,
  UpdateProfileInput,
} from './account.schema';
import * as accountService from './account.service';

const baseCookieOptions: CookieOptions = {
  httpOnly: true,
  sameSite: 'lax',
  secure: env.COOKIE_SECURE,
  path: '/',
};

function setSessionCookie(res: Response, token: string): void {
  res.cookie(CUSTOMER_COOKIE_NAME, token, {
    ...baseCookieOptions,
    maxAge: CUSTOMER_COOKIE_MAX_AGE_MS,
  });
}

/** Route di bawah requireCustomer selalu punya req.customer. */
function currentCustomer(req: Request): AuthenticatedCustomer {
  if (!req.customer) throw HttpError.unauthorized('Silakan masuk terlebih dahulu');
  return req.customer;
}

// ---------------------------------------------------------------
// Sesi & profil
// ---------------------------------------------------------------

export async function registerHandler(req: Request, res: Response): Promise<void> {
  const { customer, token } = await accountService.register(req.body as RegisterInput);
  setSessionCookie(res, token);
  created(res, { customer });
}

export async function loginHandler(req: Request, res: Response): Promise<void> {
  const { email, password } = req.body as CustomerLoginInput;
  const { customer, token } = await accountService.login(email, password);
  setSessionCookie(res, token);
  ok(res, { customer });
}

export function logoutHandler(_req: Request, res: Response): void {
  res.clearCookie(CUSTOMER_COOKIE_NAME, baseCookieOptions);
  ok(res, null);
}

/** Selalu 200: `customer` bernilai null untuk tamu (dipakai header toko untuk cek sesi). */
export function meHandler(req: Request, res: Response): void {
  ok(res, { customer: req.customer ?? null });
}

export async function updateProfileHandler(req: Request, res: Response): Promise<void> {
  const customer = await accountService.updateProfile(
    currentCustomer(req).id,
    req.body as UpdateProfileInput,
  );
  ok(res, { customer });
}

export async function changePasswordHandler(req: Request, res: Response): Promise<void> {
  await accountService.changePassword(currentCustomer(req).id, req.body as ChangePasswordInput);
  ok(res, null);
}

// ---------------------------------------------------------------
// Buku alamat
// ---------------------------------------------------------------

export async function listAddressesHandler(req: Request, res: Response): Promise<void> {
  ok(res, await accountService.listAddresses(currentCustomer(req).id));
}

export async function createAddressHandler(req: Request, res: Response): Promise<void> {
  created(res, await accountService.createAddress(currentCustomer(req).id, req.body as AddressInput));
}

export async function updateAddressHandler(req: Request, res: Response): Promise<void> {
  ok(
    res,
    await accountService.updateAddress(
      currentCustomer(req).id,
      getParam(req, 'id'),
      req.body as AddressInput,
    ),
  );
}

export async function deleteAddressHandler(req: Request, res: Response): Promise<void> {
  await accountService.deleteAddress(currentCustomer(req).id, getParam(req, 'id'));
  ok(res, null);
}

// ---------------------------------------------------------------
// Riwayat pesanan
// ---------------------------------------------------------------

export async function listOrdersHandler(req: Request, res: Response): Promise<void> {
  const query = req.query as unknown as AccountOrdersQuery;
  paginated(res, await accountService.listOrders(currentCustomer(req).id, query));
}
