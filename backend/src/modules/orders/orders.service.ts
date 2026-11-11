import { timingSafeEqual } from 'node:crypto';
import { OrderStatus, Prisma, StatusChangeSource } from '@prisma/client';
import {
  MIDTRANS_ITEM_NAME_MAX_LENGTH,
  STATUS_LABELS,
  cacheKeys,
} from '../../config/constants';
import { env } from '../../config/env';
import * as biteship from '../../integrations/biteship.client';
import {
  createSnapTransaction,
  type SnapItemDetail,
  type SnapTransactionPayload,
  type SnapTransactionResult,
} from '../../integrations/midtrans.client';
import { trackingCache } from '../../lib/cache';
import { HttpError } from '../../lib/http-error';
import { logger } from '../../lib/logger';
import { prisma } from '../../lib/prisma';
import { addMinutes } from '../../utils/date';
import { generateAccessToken, generateOrderNumber } from '../../utils/order-number';
import { transitionOrderStatus, type TransitionableOrder } from '../../utils/order-status';
import { maskPhone, normalizePhone } from '../../utils/phone';
import { resolveCart, type CartLine } from '../cart/cart.service';
import { findCourierByCode } from '../couriers/couriers.service';
import { getShippingOptions, type ShippingOption, type ShippingQuote } from '../shipping/shipping.service';
import type { CreateOrderInput, LookupOrderInput } from './orders.schema';

const ORDER_CREATE_MAX_ATTEMPTS = 5;
const ORDER_NOT_FOUND_MESSAGE = 'Pesanan tidak ditemukan';

// ---------------------------------------------------------------
// Helper
// ---------------------------------------------------------------

function truncate(text: string, maxLength: number): string {
  return text.length <= maxLength ? text : text.slice(0, maxLength);
}

function safeEqual(a: string, b: string): boolean {
  const bufferA = Buffer.from(a, 'utf8');
  const bufferB = Buffer.from(b, 'utf8');
  return bufferA.length === bufferB.length && timingSafeEqual(bufferA, bufferB);
}

function outOfStockError(details: { variantId: string; available: number }[]): HttpError {
  return new HttpError(
    409,
    'OUT_OF_STOCK',
    'Stok tidak mencukupi untuk sebagian produk di keranjang',
    details,
  );
}

function isOrderKeyCollision(err: unknown): boolean {
  if (!(err instanceof Prisma.PrismaClientKnownRequestError) || err.code !== 'P2002') {
    return false;
  }
  const target = String(err.meta?.target ?? '');
  return target.includes('orderNumber') || target.includes('accessToken');
}

// ---------------------------------------------------------------
// Checkout: POST /orders
// ---------------------------------------------------------------

interface OrderRecordInput {
  input: CreateOrderInput;
  customerId: string | null;
  lines: CartLine[];
  quote: ShippingQuote;
  option: ShippingOption;
  subtotal: number;
  grandTotal: number;
  createdAt: Date;
  expiresAt: Date;
}

/**
 * Transaksi: kurangi stok (reservasi, syarat stock >= qty) → buat Order + OrderItem (snapshot)
 * + OrderStatusHistory. Nomor pesanan di-generate ulang jika bentrok.
 */
async function createOrderRecord(data: OrderRecordInput): Promise<TransitionableOrder & {
  orderNumber: string;
  accessToken: string;
}> {
  // Urutan tetap mencegah deadlock antar checkout yang membeli varian sama.
  const lines = [...data.lines].sort((a, b) => a.variantId.localeCompare(b.variantId));
  const { input, quote, option } = data;

  for (let attempt = 1; ; attempt += 1) {
    const orderNumber = generateOrderNumber(data.createdAt);
    const accessToken = generateAccessToken();

    try {
      return await prisma.$transaction(async (tx) => {
        for (const line of lines) {
          const result = await tx.productVariant.updateMany({
            where: { id: line.variantId, isActive: true, stock: { gte: line.quantity } },
            data: { stock: { decrement: line.quantity } },
          });
          if (result.count === 0) {
            const current = await tx.productVariant.findUnique({
              where: { id: line.variantId },
              select: { stock: true, isActive: true },
            });
            throw outOfStockError([
              {
                variantId: line.variantId,
                available: current?.isActive ? Math.max(0, current.stock) : 0,
              },
            ]);
          }
        }

        return tx.order.create({
          data: {
            orderNumber,
            accessToken,
            status: OrderStatus.PENDING_PAYMENT,
            customerId: data.customerId,
            customerName: input.customer.name,
            customerPhone: input.customer.phone,
            customerEmail: input.customer.email,
            shippingAddress: input.shipping.address,
            destinationAreaId: input.shipping.areaId ?? null,
            destinationAreaLabel: input.shipping.areaLabel,
            destinationPostalCode: input.shipping.postalCode ?? null,
            notes: input.notes ?? null,
            courierCode: option.courierCode,
            courierName: option.courierName,
            courierServiceCode: option.serviceCode,
            courierServiceName: option.serviceName,
            shippingEtd: option.etd,
            isFallbackShipping: quote.isFallback,
            totalWeightGram: quote.totalWeightGram,
            chargeableWeightGram: quote.chargeableWeightGram,
            subtotal: data.subtotal,
            shippingCost: option.price,
            grandTotal: data.grandTotal,
            expiresAt: data.expiresAt,
            createdAt: data.createdAt,
            items: {
              create: data.lines.map((line) => ({
                productId: line.productId as string,
                variantId: line.variantId,
                productName: line.productName ?? '',
                variantSize: line.size ?? '',
                variantColor: line.color ?? '',
                sku: line.sku,
                imageUrl: line.imageUrl,
                unitPrice: line.unitPrice,
                weightGram: line.weightGram,
                quantity: line.quantity,
                lineTotal: line.lineTotal,
              })),
            },
            statusHistory: {
              create: {
                fromStatus: null,
                toStatus: OrderStatus.PENDING_PAYMENT,
                source: StatusChangeSource.SYSTEM,
                note: 'Pesanan dibuat',
              },
            },
          },
          select: { id: true, status: true, orderNumber: true, accessToken: true },
        });
      });
    } catch (err) {
      if (attempt < ORDER_CREATE_MAX_ATTEMPTS && isOrderKeyCollision(err)) {
        logger.warn({ attempt }, 'Nomor pesanan bentrok, generate ulang');
        continue;
      }
      throw err;
    }
  }
}

function buildSnapPayload(params: {
  orderNumber: string;
  accessToken: string;
  grandTotal: number;
  lines: CartLine[];
  option: ShippingOption;
  input: CreateOrderInput;
}): SnapTransactionPayload {
  const { input, option } = params;

  const itemDetails: SnapItemDetail[] = params.lines.map((line) => ({
    id: line.variantId,
    price: line.unitPrice,
    quantity: line.quantity,
    name: truncate(`${line.productName} - ${line.size}/${line.color}`, MIDTRANS_ITEM_NAME_MAX_LENGTH),
  }));
  if (option.price > 0) {
    itemDetails.push({
      id: 'SHIPPING',
      price: option.price,
      quantity: 1,
      name: truncate(`Ongkir ${option.courierName} ${option.serviceName}`, MIDTRANS_ITEM_NAME_MAX_LENGTH),
    });
  }

  // Midtrans mewajibkan Σ(price × quantity) === gross_amount.
  const itemsTotal = itemDetails.reduce((sum, item) => sum + item.price * item.quantity, 0);
  if (itemsTotal !== params.grandTotal) {
    throw new Error(`Total item (${itemsTotal}) tidak sama dengan grandTotal (${params.grandTotal})`);
  }

  return {
    transaction_details: {
      order_id: params.orderNumber,
      gross_amount: params.grandTotal,
    },
    item_details: itemDetails,
    customer_details: {
      first_name: input.customer.name,
      email: input.customer.email,
      phone: input.customer.phone,
      shipping_address: {
        first_name: input.customer.name,
        phone: input.customer.phone,
        address: input.shipping.address,
        city: input.shipping.city ?? undefined,
        postal_code: input.shipping.postalCode ?? undefined,
        country_code: 'IDN',
      },
    },
    expiry: { unit: 'minutes', duration: env.PAYMENT_EXPIRY_MINUTES },
    callbacks: {
      finish: `${env.APP_URL}/orders/${encodeURIComponent(params.orderNumber)}?token=${params.accessToken}`,
    },
  };
}

export async function createOrder(input: CreateOrderInput, customerId: string | null = null) {
  // 1–2. Hitung ulang harga, berat & stok dari DB (server = sumber kebenaran).
  const cart = await resolveCart(input.items);
  const problems = cart.items.filter((line) => line.status !== 'OK');
  if (problems.length > 0) {
    throw outOfStockError(
      problems.map((line) => ({
        variantId: line.variantId,
        available: line.status === 'UNAVAILABLE' ? 0 : line.stock,
      })),
    );
  }

  // 3. Ongkir dari fungsi yang SAMA dengan POST /shipping/rates.
  const quote = await getShippingOptions(
    {
      destinationAreaId: input.shipping.areaId,
      destinationPostalCode: input.shipping.postalCode,
      items: input.items,
    },
    cart,
  );
  const option = quote.options.find(
    (candidate) =>
      candidate.courierCode === input.shipping.courierCode &&
      candidate.serviceCode === input.shipping.serviceCode,
  );
  if (!option) {
    throw new HttpError(
      422,
      'SHIPPING_OPTION_INVALID',
      'Opsi pengiriman yang dipilih sudah tidak tersedia, silakan pilih ulang',
    );
  }

  // 4. Total.
  const subtotal = cart.subtotal;
  const grandTotal = subtotal + option.price;
  const createdAt = new Date();
  const expiresAt = addMinutes(createdAt, env.PAYMENT_EXPIRY_MINUTES);

  // 5. Reservasi stok + simpan pesanan.
  const order = await createOrderRecord({
    input,
    customerId,
    lines: cart.items,
    quote,
    option,
    subtotal,
    grandTotal,
    createdAt,
    expiresAt,
  });

  // 6. Buat transaksi Snap (di luar transaksi DB). Gagal → CANCELLED + stok kembali → 502.
  let snap: SnapTransactionResult;
  try {
    snap = await createSnapTransaction(
      buildSnapPayload({
        orderNumber: order.orderNumber,
        accessToken: order.accessToken,
        grandTotal,
        lines: cart.items,
        option,
        input,
      }),
    );
  } catch (err) {
    logger.error({ err, orderNumber: order.orderNumber }, 'Gagal membuat transaksi Midtrans Snap');
    try {
      await prisma.$transaction((tx) =>
        transitionOrderStatus(
          tx,
          order,
          OrderStatus.CANCELLED,
          StatusChangeSource.SYSTEM,
          'Gagal membuat transaksi Midtrans',
        ),
      );
    } catch (cancelErr) {
      logger.error(
        { err: cancelErr, orderNumber: order.orderNumber },
        'Gagal membatalkan pesanan setelah Snap gagal',
      );
    }
    throw new HttpError(
      502,
      'PAYMENT_GATEWAY_ERROR',
      'Pembayaran sedang gangguan, coba lagi beberapa saat.',
    );
  }

  await prisma.order.update({
    where: { id: order.id },
    data: { snapToken: snap.token, snapRedirectUrl: snap.redirectUrl },
  });

  logger.info({ orderNumber: order.orderNumber, grandTotal }, 'Pesanan dibuat');

  // 7. Respons.
  return {
    orderNumber: order.orderNumber,
    accessToken: order.accessToken,
    grandTotal,
    redirectUrl: snap.redirectUrl,
    expiresAt,
  };
}

// ---------------------------------------------------------------
// Cek pesanan: POST /orders/lookup
// ---------------------------------------------------------------

export async function lookupOrder(input: LookupOrderInput) {
  const order = await prisma.order.findUnique({
    where: { orderNumber: input.orderNumber },
    select: { orderNumber: true, accessToken: true, customerPhone: true },
  });

  // Pesan sama untuk semua kasus agar tidak membocorkan keberadaan nomor pesanan.
  if (!order || !safeEqual(order.customerPhone, normalizePhone(input.phone))) {
    throw HttpError.notFound(ORDER_NOT_FOUND_MESSAGE);
  }

  return { orderNumber: order.orderNumber, accessToken: order.accessToken };
}

// ---------------------------------------------------------------
// Status pesanan publik: GET /orders/:orderNumber?token=
// ---------------------------------------------------------------

/** Halaman pesanan publik wajib `accessToken` yang cocok; nomor pesanan saja tidak cukup. */
function assertAccess<T extends { accessToken: string }>(
  order: T | null,
  token: string | undefined,
): asserts order is T {
  if (!order || !token || !safeEqual(order.accessToken, token)) {
    throw HttpError.notFound(ORDER_NOT_FOUND_MESSAGE);
  }
}

export async function getPublicOrder(orderNumber: string, token: string | undefined) {
  const order = await prisma.order.findUnique({
    where: { orderNumber },
    include: { items: { orderBy: { id: 'asc' } } },
  });
  assertAccess(order, token);

  const trackingCourier = order.trackingCourierCode
    ? await findCourierByCode(order.trackingCourierCode)
    : null;
  const canPay =
    order.status === OrderStatus.PENDING_PAYMENT &&
    Date.now() < order.expiresAt.getTime() &&
    Boolean(order.snapRedirectUrl);

  return {
    orderNumber: order.orderNumber,
    status: order.status,
    statusLabel: STATUS_LABELS[order.status],
    createdAt: order.createdAt,
    expiresAt: order.expiresAt,
    paidAt: order.paidAt,
    customer: {
      name: order.customerName,
      phoneMasked: maskPhone(order.customerPhone),
    },
    shipping: {
      address: order.shippingAddress,
      areaLabel: order.destinationAreaLabel,
      courierName: order.courierName,
      serviceName: order.courierServiceName,
      etd: order.shippingEtd,
      isFallback: order.isFallbackShipping,
      trackingNumber: order.trackingNumber,
      trackingCourierCode: order.trackingCourierCode,
      trackingCourierName: trackingCourier?.name ?? null,
      officialTrackingUrl: trackingCourier?.trackingUrl ?? null,
    },
    items: order.items.map((item) => ({
      productName: item.productName,
      size: item.variantSize,
      color: item.variantColor,
      imageUrl: item.imageUrl,
      unitPrice: item.unitPrice,
      quantity: item.quantity,
      lineTotal: item.lineTotal,
    })),
    subtotal: order.subtotal,
    shippingCost: order.shippingCost,
    grandTotal: order.grandTotal,
    payment: {
      paymentType: order.paymentType,
      canPay,
      redirectUrl: canPay ? order.snapRedirectUrl : null,
    },
  };
}

// ---------------------------------------------------------------
// Lacak resi: GET /orders/:orderNumber/tracking?token=
// ---------------------------------------------------------------

export interface TrackingHistoryEntry {
  note: string;
  status: string | null;
  updatedAt: string | null;
}

export interface TrackingInfo {
  trackingNumber: string;
  courierCode: string;
  courierName: string;
  source: 'biteship' | 'unavailable';
  status: string | null;
  history: TrackingHistoryEntry[];
  officialTrackingUrl: string | null;
  fetchedAt: string;
}

function toIsoDate(value: string | null | undefined): string | null {
  if (!value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value : date.toISOString();
}

function timestampOf(value: string | null): number {
  const time = value ? Date.parse(value) : Number.NaN;
  return Number.isNaN(time) ? 0 : time;
}

async function getTrackingInfo(courierCode: string, trackingNumber: string): Promise<TrackingInfo> {
  const cacheKey = cacheKeys.tracking(courierCode, trackingNumber);
  const cached = trackingCache.get<TrackingInfo>(cacheKey);
  if (cached) {
    logger.debug({ cacheKey }, 'Tracking: cache hit');
    return cached;
  }

  const courier = await findCourierByCode(courierCode);
  const courierName = courier?.name ?? courierCode.toUpperCase();
  const fallbackUrl = courier?.trackingUrl ?? null;

  try {
    const result = await biteship.trackWaybill(trackingNumber, courierCode);
    const history = (result.history ?? [])
      .map(
        (entry): TrackingHistoryEntry => ({
          note: entry.note ?? '',
          status: entry.status ?? null,
          updatedAt: toIsoDate(entry.updated_at),
        }),
      )
      .sort((a, b) => timestampOf(b.updatedAt) - timestampOf(a.updatedAt));

    const info: TrackingInfo = {
      trackingNumber,
      courierCode,
      courierName,
      source: 'biteship',
      status: result.status ?? null,
      history,
      officialTrackingUrl: result.link?.trim() || fallbackUrl,
      fetchedAt: new Date().toISOString(),
    };
    trackingCache.set(cacheKey, info);
    logger.debug({ cacheKey }, 'Tracking: cache miss, hasil Biteship disimpan');
    return info;
  } catch (err) {
    // Kegagalan tidak di-cache.
    logger.warn({ err, cacheKey }, 'Lacak resi Biteship gagal');
    return {
      trackingNumber,
      courierCode,
      courierName,
      source: 'unavailable',
      status: null,
      history: [],
      officialTrackingUrl: fallbackUrl,
      fetchedAt: new Date().toISOString(),
    };
  }
}

export async function getOrderTracking(
  orderNumber: string,
  token: string | undefined,
): Promise<TrackingInfo> {
  const order = await prisma.order.findUnique({
    where: { orderNumber },
    select: { accessToken: true, trackingNumber: true, trackingCourierCode: true },
  });
  assertAccess(order, token);

  if (!order.trackingNumber || !order.trackingCourierCode) {
    throw HttpError.notFound('Resi belum tersedia');
  }

  return getTrackingInfo(order.trackingCourierCode, order.trackingNumber);
}

/** Hapus cache tracking (dipakai saat admin mengubah nomor resi). */
export function invalidateTrackingCache(courierCode: string, trackingNumber: string): void {
  trackingCache.del(cacheKeys.tracking(courierCode, trackingNumber));
}
