import { Router } from 'express';
import { loginLimiter } from '../../middlewares/rate-limit';
import { requireAdmin } from '../../middlewares/require-admin';
import { validate } from '../../middlewares/validate';
import { loginHandler, logoutHandler, meHandler } from './auth.controller';
import { loginSchema } from './auth.schema';

/** Dipasang di /api/v1/admin/auth */
export const authRouter = Router();

authRouter.post('/login', loginLimiter, validate({ body: loginSchema }), loginHandler);
authRouter.post('/logout', logoutHandler);
authRouter.get('/me', requireAdmin, meHandler);
