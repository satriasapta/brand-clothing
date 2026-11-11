import bcrypt from 'bcryptjs';
import jwt, { type SignOptions } from 'jsonwebtoken';
import { env } from '../../config/env';
import { HttpError } from '../../lib/http-error';
import { prisma } from '../../lib/prisma';
import type { AuthenticatedAdmin } from '../../types/express';

/**
 * Hash bcrypt (cost 12) dari string acak, dipakai saat email tidak terdaftar agar waktu respons
 * login sama dengan saat password salah (mencegah enumerasi email).
 */
const DUMMY_PASSWORD_HASH = '$2b$12$F9D0AwfgF2ob3eaKTPghJeVpmr8VoqK800hFiEN5I6N1zIPEK4XMi';

const publicAdminSelect = { id: true, email: true, name: true } as const;

export function signAdminToken(adminId: string): string {
  return jwt.sign({}, env.JWT_SECRET, {
    algorithm: 'HS256',
    subject: adminId,
    expiresIn: env.JWT_EXPIRES_IN as SignOptions['expiresIn'],
  });
}

/** Mengembalikan id admin jika token valid, selain itu null. */
export function verifyAdminToken(token: string): string | null {
  try {
    const payload = jwt.verify(token, env.JWT_SECRET, { algorithms: ['HS256'] });
    if (typeof payload === 'string' || typeof payload.sub !== 'string' || !payload.sub) {
      return null;
    }
    // Token pelanggan (punya klaim `aud`) ditandatangani dengan secret yang sama — tolak di sini.
    if (payload.aud !== undefined) {
      return null;
    }
    return payload.sub;
  } catch {
    return null;
  }
}

export async function login(
  email: string,
  password: string,
): Promise<{ admin: AuthenticatedAdmin; token: string }> {
  const admin = await prisma.admin.findUnique({ where: { email } });
  const passwordValid = await bcrypt.compare(password, admin?.passwordHash ?? DUMMY_PASSWORD_HASH);

  if (!admin || !passwordValid) {
    throw new HttpError(401, 'INVALID_CREDENTIALS', 'Email atau password salah');
  }

  const updated = await prisma.admin.update({
    where: { id: admin.id },
    data: { lastLoginAt: new Date() },
    select: publicAdminSelect,
  });

  return { admin: updated, token: signAdminToken(admin.id) };
}
