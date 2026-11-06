import type { Request, Response } from 'express';
import { handleMidtransNotification } from './payments.service';

export async function midtransWebhookHandler(req: Request, res: Response): Promise<void> {
  await handleMidtransNotification(req.body);
  res.status(200).json({ success: true });
}
