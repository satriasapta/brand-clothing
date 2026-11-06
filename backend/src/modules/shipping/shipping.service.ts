import {
  AREA_SEARCH_LIMIT,
  FLAT_SHIPPING_OPTION,
  SHIPPING_PACKAGE_NAME,
  cacheKeys,
  isCourierCode,
} from '../../config/constants';
import { biteshipCouriers, env } from '../../config/env';
import * as biteship from '../../integrations/biteship.client';
import { areasCache, ratesCache } from '../../lib/cache';
import { HttpError } from '../../lib/http-error';
import { logger } from '../../lib/logger';
import { toChargeableWeight } from '../../utils/weight';
import type { CartItemInput } from '../cart/cart.schema';
import { resolveCart, type ResolvedCart } from '../cart/cart.service';
import { getActiveCourierCodes } from '../couriers/couriers.service';
import { getShippingSettingsSafe } from '../settings/settings.service';

// ---------------------------------------------------------------
// Tipe
// ---------------------------------------------------------------

export interface AreaResult {
  id: string;
  name: string;
  district: string | null;
  city: string | null;
  province: string | null;
  postalCode: string | null;
}

export interface ShippingOption {
  courierCode: string;
  courierName: string;
  serviceCode: string;
  serviceName: string;
  description: string | null;
  etd: string | null;
  price: number;
}

export interface ShippingQuote {
  isFallback: boolean;
  totalWeightGram: number;
  chargeableWeightGram: number;
  options: ShippingOption[];
}

export interface GetShippingOptionsInput {
  destinationAreaId?: string | null;
  destinationPostalCode?: string | null;
  items: CartItemInput[];
}

// ---------------------------------------------------------------
// Pencarian area (kecamatan)
// ---------------------------------------------------------------

function mapArea(area: biteship.BiteshipArea): AreaResult {
  const postalCode =
    area.postal_code === null || area.postal_code === undefined || area.postal_code === ''
      ? null
      : String(area.postal_code);
  return {
    id: area.id,
    name: area.name,
    district: area.administrative_division_level_3_name ?? null,
    city: area.administrative_division_level_2_name ?? null,
    province: area.administrative_division_level_1_name ?? null,
    postalCode,
  };
}

export async function searchAreas(query: string): Promise<AreaResult[]> {
  const cacheKey = cacheKeys.areas(query);
  const cached = areasCache.get<AreaResult[]>(cacheKey);
  if (cached) {
    logger.debug({ cacheKey }, 'Area: cache hit');
    return cached;
  }

  try {
    const areas = await biteship.searchAreas(query.trim());
    const results = areas.slice(0, AREA_SEARCH_LIMIT).map(mapArea);
    areasCache.set(cacheKey, results);
    logger.debug({ cacheKey, count: results.length }, 'Area: cache miss, hasil Biteship disimpan');
    return results;
  } catch (err) {
    logger.warn({ err, cacheKey }, 'Pencarian area Biteship gagal');
    throw new HttpError(
      503,
      'SHIPPING_AREA_UNAVAILABLE',
      'Pencarian kecamatan sedang tidak tersedia, silakan isi alamat secara manual',
    );
  }
}

// ---------------------------------------------------------------
// Ongkir (Rates) + fallback tarif flat
// ---------------------------------------------------------------

const DURATION_UNIT_LABELS: Record<string, string> = {
  days: 'hari',
  day: 'hari',
  hours: 'jam',
  hour: 'jam',
};

function formatEtd(pricing: biteship.BiteshipPricing): string | null {
  const range = pricing.shipment_duration_range?.trim();
  if (range) {
    const unit = pricing.shipment_duration_unit?.trim().toLowerCase() ?? 'days';
    const label = DURATION_UNIT_LABELS[unit] ?? unit;
    return `${range.replace(/\s*-\s*/g, ' - ')} ${label}`;
  }

  const duration = pricing.duration?.trim();
  if (!duration) return null;
  return duration
    .replace(/\bdays?\b/gi, 'hari')
    .replace(/\bhours?\b/gi, 'jam')
    .replace(/\s*-\s*/g, ' - ');
}

function normalizePricing(pricing: biteship.BiteshipPricing[]): ShippingOption[] {
  return pricing
    .map((item) => ({ ...item, courier_code: item.courier_code?.trim().toLowerCase() ?? '' }))
    .filter(
      (item) =>
        isCourierCode(item.courier_code) &&
        Boolean(item.courier_service_code) &&
        Number.isFinite(item.price) &&
        item.price >= 0,
    )
    .map((item) => ({
      courierCode: item.courier_code,
      courierName: item.courier_name,
      serviceCode: item.courier_service_code,
      serviceName: item.courier_service_name,
      description: item.description ?? null,
      etd: formatEtd(item),
      price: Math.round(item.price),
    }));
}

async function buildFallbackOption(): Promise<ShippingOption> {
  const settings = await getShippingSettingsSafe();
  return {
    ...FLAT_SHIPPING_OPTION,
    etd: settings.flatShippingEtd,
    price: settings.flatShippingCost,
  };
}

/** Ambil opsi ongkir Biteship (pakai cache) untuk 1 paket gabungan. Melempar error jika Biteship gagal. */
async function fetchCourierOptions(params: {
  destinationAreaId?: string | null;
  destinationPostalCode?: string | null;
  chargeableWeightGram: number;
  value: number;
}): Promise<ShippingOption[]> {
  const useAreaId = Boolean(params.destinationAreaId);
  const origin = useAreaId ? env.BITESHIP_ORIGIN_AREA_ID : `pc${env.BITESHIP_ORIGIN_POSTAL_CODE}`;
  const destination = useAreaId
    ? (params.destinationAreaId as string)
    : `pc${params.destinationPostalCode}`;
  const cacheKey = cacheKeys.rates(origin, destination, params.chargeableWeightGram);

  const cached = ratesCache.get<ShippingOption[]>(cacheKey);
  if (cached) {
    logger.info({ cacheKey }, 'Ongkir: cache hit (Biteship tidak dipanggil)');
    return cached;
  }

  logger.info({ cacheKey }, 'Ongkir: cache miss, memanggil Biteship Rates');
  const pricing = await biteship.getRates({
    ...(useAreaId
      ? {
          origin_area_id: env.BITESHIP_ORIGIN_AREA_ID,
          destination_area_id: params.destinationAreaId as string,
        }
      : {
          origin_postal_code: Number(env.BITESHIP_ORIGIN_POSTAL_CODE),
          destination_postal_code: Number(params.destinationPostalCode),
        }),
    // Selalu minta semua kurir; filter kurir aktif dilakukan setelah cache.
    couriers: biteshipCouriers.join(','),
    items: [
      {
        name: SHIPPING_PACKAGE_NAME,
        value: params.value,
        weight: params.chargeableWeightGram,
        quantity: 1,
      },
    ],
  });

  const options = normalizePricing(pricing);
  if (options.length > 0) {
    ratesCache.set(cacheKey, options);
  }
  return options;
}

/**
 * Fungsi tunggal penentu opsi ongkir — dipakai oleh POST /shipping/rates DAN POST /orders.
 * Berat & nilai paket dihitung ulang dari DB. `preResolvedCart` opsional untuk menghindari
 * query ulang jika pemanggil sudah menghitung keranjang dengan `resolveCart(items)`.
 */
export async function getShippingOptions(
  input: GetShippingOptionsInput,
  preResolvedCart?: ResolvedCart,
): Promise<ShippingQuote> {
  const cart = preResolvedCart ?? (await resolveCart(input.items));
  if (cart.totalWeightGram <= 0 || cart.subtotal <= 0) {
    throw HttpError.validation('Keranjang tidak berisi produk yang tersedia', [
      { path: 'items', message: 'Tidak ada produk yang tersedia di keranjang' },
    ]);
  }

  const totalWeightGram = cart.totalWeightGram;
  const chargeableWeightGram = toChargeableWeight(totalWeightGram);

  let options: ShippingOption[] = [];
  let fallbackReason: string | null = null;

  try {
    const allOptions = await fetchCourierOptions({
      destinationAreaId: input.destinationAreaId,
      destinationPostalCode: input.destinationPostalCode,
      chargeableWeightGram,
      value: cart.subtotal,
    });
    const activeCodes = await getActiveCourierCodes();
    options = allOptions.filter((option) => activeCodes.has(option.courierCode));
    if (options.length === 0) {
      fallbackReason =
        allOptions.length === 0
          ? 'Biteship tidak mengembalikan opsi kurir'
          : 'Tidak ada opsi untuk kurir aktif';
    }
  } catch (err) {
    fallbackReason = err instanceof Error ? err.message : String(err);
  }

  if (fallbackReason !== null) {
    logger.warn(
      {
        reason: fallbackReason,
        destinationAreaId: input.destinationAreaId ?? null,
        destinationPostalCode: input.destinationPostalCode ?? null,
        chargeableWeightGram,
      },
      'Ongkir: memakai fallback tarif flat',
    );
    return {
      isFallback: true,
      totalWeightGram,
      chargeableWeightGram,
      options: [await buildFallbackOption()],
    };
  }

  return {
    isFallback: false,
    totalWeightGram,
    chargeableWeightGram,
    options: [...options].sort((a, b) => a.price - b.price),
  };
}
