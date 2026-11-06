import { env } from '../../config/env';
import { logger } from '../../lib/logger';
import { prisma } from '../../lib/prisma';
import type { UpdateShippingSettingsInput } from './settings.schema';

const STORE_SETTING_ID = 1; // singleton

export interface ShippingSettings {
  flatShippingCost: number;
  flatShippingEtd: string;
}

const defaultSettings = (): ShippingSettings => ({
  flatShippingCost: env.FLAT_SHIPPING_COST_DEFAULT,
  flatShippingEtd: env.FLAT_SHIPPING_ETD_DEFAULT,
});

export async function getShippingSettings(): Promise<ShippingSettings> {
  const setting = await prisma.storeSetting.upsert({
    where: { id: STORE_SETTING_ID },
    create: { id: STORE_SETTING_ID, ...defaultSettings() },
    update: {},
    select: { flatShippingCost: true, flatShippingEtd: true },
  });
  return setting;
}

/** Untuk fallback ongkir: jika DB gagal dibaca, pakai nilai default dari env. */
export async function getShippingSettingsSafe(): Promise<ShippingSettings> {
  try {
    return await getShippingSettings();
  } catch (err) {
    logger.warn({ err }, 'Gagal membaca StoreSetting, memakai tarif flat default dari env');
    return defaultSettings();
  }
}

export async function updateShippingSettings(
  input: UpdateShippingSettingsInput,
): Promise<ShippingSettings> {
  return prisma.storeSetting.upsert({
    where: { id: STORE_SETTING_ID },
    create: { id: STORE_SETTING_ID, ...defaultSettings(), ...stripUndefined(input) },
    update: stripUndefined(input),
    select: { flatShippingCost: true, flatShippingEtd: true },
  });
}

function stripUndefined(input: UpdateShippingSettingsInput): Partial<ShippingSettings> {
  return {
    ...(input.flatShippingCost !== undefined ? { flatShippingCost: input.flatShippingCost } : {}),
    ...(input.flatShippingEtd !== undefined ? { flatShippingEtd: input.flatShippingEtd } : {}),
  };
}
