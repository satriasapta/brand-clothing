import NodeCache from 'node-cache';
import { env } from '../config/env';

// In-memory cache (hanya hidup di 1 proses → PM2 wajib fork + 1 instance).

/** Cache hasil ongkir Biteship yang sudah dinormalisasi. TTL default 24 jam. */
export const ratesCache = new NodeCache({ stdTTL: env.RATES_CACHE_TTL_SECONDS, checkperiod: 600 });

/** Cache hasil pencarian area Biteship. TTL default 24 jam. */
export const areasCache = new NodeCache({ stdTTL: env.AREAS_CACHE_TTL_SECONDS, checkperiod: 600 });

/** Cache hasil lacak resi Biteship. TTL default 3 jam. */
export const trackingCache = new NodeCache({
  stdTTL: env.TRACKING_CACHE_TTL_SECONDS,
  checkperiod: 600,
});
