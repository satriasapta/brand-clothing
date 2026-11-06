import type { Request, Response } from 'express';
import { ok } from '../../lib/response';
import type { UpdateShippingSettingsInput } from './settings.schema';
import * as settingsService from './settings.service';

export async function getShippingSettingsHandler(_req: Request, res: Response): Promise<void> {
  ok(res, await settingsService.getShippingSettings());
}

export async function updateShippingSettingsHandler(req: Request, res: Response): Promise<void> {
  ok(
    res,
    await settingsService.updateShippingSettings(req.body as UpdateShippingSettingsInput),
  );
}
