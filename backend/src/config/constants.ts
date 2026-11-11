import { OrderStatus } from '@prisma/client';

export const API_PREFIX = '/api/v1';

// ---------------------------------------------------------------
// Kurir & pengiriman
// ---------------------------------------------------------------

export const COURIER_CODES = ['jne', 'jnt', 'sicepat'] as const;
export type CourierCode = (typeof COURIER_CODES)[number];

export function isCourierCode(value: string): value is CourierCode {
  return (COURIER_CODES as readonly string[]).includes(value);
}

export const FLAT_SHIPPING_OPTION = {
  courierCode: 'flat',
  courierName: 'Pengiriman Standar',
  serviceCode: 'flat',
  serviceName: 'Tarif Flat',
  description: 'Kurir akan dipilihkan oleh toko',
} as const;

/** Nama item paket gabungan yang dikirim ke Biteship Rates. */
export const SHIPPING_PACKAGE_NAME = 'Paket Pakaian';
export const AREA_SEARCH_LIMIT = 10;

// ---------------------------------------------------------------
// Status pesanan
// ---------------------------------------------------------------

/** Status yang dihitung sebagai pesanan terbayar (dashboard). */
export const PAID_STATUSES: OrderStatus[] = [
  OrderStatus.PAID,
  OrderStatus.PROCESSING,
  OrderStatus.SHIPPED,
  OrderStatus.COMPLETED,
];

/** Pesanan yang perlu diproses admin. */
export const TO_PROCESS_STATUSES: OrderStatus[] = [OrderStatus.PAID, OrderStatus.PROCESSING];

/** Status yang boleh diset admin lewat PATCH /admin/orders/:id/status. */
export const ADMIN_SETTABLE_STATUSES: OrderStatus[] = [
  OrderStatus.PROCESSING,
  OrderStatus.COMPLETED,
  OrderStatus.CANCELLED,
];

/** Status yang boleh menerima input resi. */
export const TRACKING_INPUT_STATUSES: OrderStatus[] = [
  OrderStatus.PAID,
  OrderStatus.PROCESSING,
  OrderStatus.SHIPPED,
];

export const STATUS_LABELS: Record<OrderStatus, string> = {
  PENDING_PAYMENT: 'Menunggu Pembayaran',
  PAID: 'Dibayar',
  PROCESSING: 'Diproses',
  SHIPPED: 'Dikirim',
  COMPLETED: 'Selesai',
  EXPIRED: 'Kedaluwarsa',
  CANCELLED: 'Dibatalkan',
};

// ---------------------------------------------------------------
// Auth admin
// ---------------------------------------------------------------

export const AUTH_COOKIE_NAME = 'admin_token';
export const AUTH_COOKIE_MAX_AGE_MS = 24 * 60 * 60 * 1000; // 1 hari
export const BCRYPT_COST = 12;

// ---------------------------------------------------------------
// Akun pelanggan
// ---------------------------------------------------------------

export const CUSTOMER_COOKIE_NAME = 'customer_token';
export const CUSTOMER_SESSION_DAYS = 30;
export const CUSTOMER_COOKIE_MAX_AGE_MS = CUSTOMER_SESSION_DAYS * 24 * 60 * 60 * 1000;
/** Klaim `aud` pada JWT pelanggan; token admin tidak punya `aud`, jadi keduanya tidak tertukar. */
export const CUSTOMER_TOKEN_AUDIENCE = 'customer';
export const CUSTOMER_PASSWORD_MIN_LENGTH = 8;
export const MAX_CUSTOMER_ADDRESSES = 10;

// ---------------------------------------------------------------
// Job & integrasi
// ---------------------------------------------------------------

export const ORDER_EXPIRE_JOB_INTERVAL_MS = 15 * 60 * 1000;
/** Pesanan baru di-expire oleh job jika sudah lewat expiresAt + 15 menit. */
export const ORDER_EXPIRE_GRACE_MS = 15 * 60 * 1000;
export const ORDER_EXPIRE_BATCH_SIZE = 200;

export const MIDTRANS_TIMEOUT_MS = 15_000;
export const MIDTRANS_ITEM_NAME_MAX_LENGTH = 50;

// ---------------------------------------------------------------
// Upload gambar produk
// ---------------------------------------------------------------

export const PRODUCT_IMAGE_SUBDIR = 'products';
export const PRODUCT_IMAGE_URL_PREFIX = '/uploads/products/';
export const MAX_IMAGES_PER_UPLOAD = 8;
export const ALLOWED_IMAGE_MIME_TYPES: Readonly<Record<string, string>> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
};

// ---------------------------------------------------------------
// Katalog
// ---------------------------------------------------------------

/** Urutan tampilan ukuran; ukuran lain ditaruh setelahnya sesuai urutan dibuat. */
export const SIZE_ORDER = [
  'XXS',
  'XS',
  'S',
  'M',
  'L',
  'XL',
  'XXL',
  '2XL',
  'XXXL',
  '3XL',
  '4XL',
  '5XL',
  'ALL SIZE',
];

// ---------------------------------------------------------------
// Cache keys (node-cache)
// ---------------------------------------------------------------

export const cacheKeys = {
  areas: (query: string) => `areas:${query.trim().toLowerCase()}`,
  rates: (origin: string, destination: string, chargeableWeightGram: number) =>
    `rates:${origin}-${destination}-${chargeableWeightGram}`,
  tracking: (courierCode: string, trackingNumber: string) =>
    `tracking:${courierCode}-${trackingNumber}`,
};
