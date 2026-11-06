export const PHONE_REGEX = /^08[0-9]{8,12}$/;

/**
 * Normalisasi nomor HP ke format 08xxxxxxxxxx.
 * Menghapus spasi/tanda hubung/titik/kurung, lalu awalan +62 atau 62 diganti 0.
 */
export function normalizePhone(raw: string): string {
  let phone = raw.trim().replace(/[\s\-().]/g, '');
  if (phone.startsWith('+62')) {
    phone = `0${phone.slice(3)}`;
  } else if (phone.startsWith('62')) {
    phone = `0${phone.slice(2)}`;
  }
  return phone;
}

export function isValidPhone(phone: string): boolean {
  return PHONE_REGEX.test(phone);
}

/** Contoh: 081234567890 → 0812****7890 */
export function maskPhone(phone: string): string {
  if (phone.length <= 8) {
    return `${phone.slice(0, 2)}****${phone.slice(-2)}`;
  }
  return `${phone.slice(0, 4)}****${phone.slice(-4)}`;
}
