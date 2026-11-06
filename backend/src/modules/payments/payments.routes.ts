import { Router } from 'express';
import { midtransWebhookHandler } from './payments.controller';

/** Dipasang di /api/v1/payments — tanpa auth & tanpa rate limit (verifikasi lewat signature). */
export const paymentsRouter = Router();

paymentsRouter.post('/midtrans-webhook', midtransWebhookHandler);
