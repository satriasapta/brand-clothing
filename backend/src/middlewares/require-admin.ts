import type { RequestHandler } from 'express';
import { AUTH_COOKIE_NAME } from '../config/constants';
import { HttpError } from '../lib/http-error';
import { prisma } from '../lib/prisma';
import { verifyAdminToken } from '../modules/auth/auth.service';

/** Verifikasi JWT di cookie `admin_token` → isi `req.admin`. */
export const requireAdmin: RequestHandler = async (req, _res, next) => {
  const token: unknown = req.cookies?.[AUTH_COOKIE_NAME];
  if (typeof token !== 'string' || token.length === 0) {
    throw HttpError.unauthorized();
  }

  const adminId = verifyAdminToken(token);
  if (!adminId) {
    throw HttpError.unauthorized('Sesi tidak valid, silakan login kembali');
  }

  const admin = await prisma.admin.findUnique({
    where: { id: adminId },
    select: { id: true, email: true, name: true },
  });
  if (!admin) {
    throw HttpError.unauthorized('Sesi tidak valid, silakan login kembali');
  }

  req.admin = admin;
  next();
};
