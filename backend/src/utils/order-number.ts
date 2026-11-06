import { randomBytes, randomInt } from 'node:crypto';
import { formatDateCompactWIB } from './date';

const ORDER_SUFFIX_CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
const ORDER_SUFFIX_LENGTH = 5;

/** Format: INV-{YYYYMMDD WIB}-{5 karakter acak A-Z0-9}, contoh INV-20261105-7K2QX. */
export function generateOrderNumber(now: Date = new Date()): string {
  let suffix = '';
  for (let i = 0; i < ORDER_SUFFIX_LENGTH; i += 1) {
    suffix += ORDER_SUFFIX_CHARS[randomInt(ORDER_SUFFIX_CHARS.length)];
  }
  return `INV-${formatDateCompactWIB(now)}-${suffix}`;
}

/** Token akses halaman status pesanan publik: 32 karakter hex acak. */
export function generateAccessToken(): string {
  return randomBytes(16).toString('hex');
}
