import { Router } from 'express';
import { optionalCustomer, requireCustomer } from '../../middlewares/customer-auth';
import { customerLoginLimiter, registerLimiter } from '../../middlewares/rate-limit';
import { validate } from '../../middlewares/validate';
import {
  changePasswordHandler,
  createAddressHandler,
  deleteAddressHandler,
  listAddressesHandler,
  listOrdersHandler,
  loginHandler,
  logoutHandler,
  meHandler,
  registerHandler,
  updateAddressHandler,
  updateProfileHandler,
} from './account.controller';
import {
  accountOrdersQuerySchema,
  addressIdParamsSchema,
  addressSchema,
  changePasswordSchema,
  customerLoginSchema,
  registerSchema,
  updateProfileSchema,
} from './account.schema';

// NOTE(scope): akun pembeli ditambahkan atas permintaan pemilik proyek (lihat schema.prisma).

/** Dipasang di /api/v1/account */
export const accountRouter = Router();

accountRouter.post('/register', registerLimiter, validate({ body: registerSchema }), registerHandler);
accountRouter.post(
  '/login',
  customerLoginLimiter,
  validate({ body: customerLoginSchema }),
  loginHandler,
);
accountRouter.post('/logout', logoutHandler);
accountRouter.get('/me', optionalCustomer, meHandler);

// Semua route di bawah ini wajib cookie customer_token.
accountRouter.use(requireCustomer);

accountRouter.patch('/me', validate({ body: updateProfileSchema }), updateProfileHandler);
accountRouter.patch('/password', validate({ body: changePasswordSchema }), changePasswordHandler);

accountRouter.get('/addresses', listAddressesHandler);
accountRouter.post('/addresses', validate({ body: addressSchema }), createAddressHandler);
accountRouter.patch(
  '/addresses/:id',
  validate({ params: addressIdParamsSchema, body: addressSchema }),
  updateAddressHandler,
);
accountRouter.delete(
  '/addresses/:id',
  validate({ params: addressIdParamsSchema }),
  deleteAddressHandler,
);

accountRouter.get('/orders', validate({ query: accountOrdersQuerySchema }), listOrdersHandler);
