import type { CookieOptions, Request, Response } from 'express';
import { AUTH_COOKIE_MAX_AGE_MS, AUTH_COOKIE_NAME } from '../../config/constants';
import { env } from '../../config/env';
import { ok } from '../../lib/response';
import type { LoginInput } from './auth.schema';
import * as authService from './auth.service';

const baseCookieOptions: CookieOptions = {
  httpOnly: true,
  sameSite: 'lax',
  secure: env.COOKIE_SECURE,
  path: '/',
};

export async function loginHandler(req: Request, res: Response): Promise<void> {
  const { email, password } = req.body as LoginInput;
  const { admin, token } = await authService.login(email, password);

  res.cookie(AUTH_COOKIE_NAME, token, { ...baseCookieOptions, maxAge: AUTH_COOKIE_MAX_AGE_MS });
  ok(res, { admin });
}

export function logoutHandler(_req: Request, res: Response): void {
  res.clearCookie(AUTH_COOKIE_NAME, baseCookieOptions);
  ok(res, null);
}

export function meHandler(req: Request, res: Response): void {
  ok(res, { admin: req.admin });
}
