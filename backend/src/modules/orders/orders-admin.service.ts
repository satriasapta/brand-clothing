import { OrderStatus, Prisma, StatusChangeSource } from '@prisma/client';
import {
  ADMIN_SETTABLE_STATUSES,
  STATUS_LABELS,
  TRACKING_INPUT_STATUSES,
  isCourierCode,
} from '../../config/constants';
import { HttpError } from '../../lib/http-error';
import { prisma } from '../../lib/prisma';
import { buildPaginationMeta, toSkipTake } from '../../lib/response';
import { canTransition, invalidTransitionError, transitionOrderStatus } from '../../utils/order-status';
import { normalizePhone } from '../../utils/phone';
import type {
  AdminOrderListQuery,
  UpdateOrderStatusInput,
  UpdateTrackingInput,
} from './orders.schema';
import { invalidateTrackingCache } from './orders.service';

const CONCURRENT_CHANGE_MESSAGE = 'Status pesanan sudah berubah, muat ulang halaman';

function concurrentChangeError(): HttpError {
  return new HttpError(422, 'INVALID_STATUS_TRANSITION', CONCURRENT_CHANGE_MESSAGE);
}

export async function listAdminOrders(query: AdminOrderListQuery) {
  const search = query.search;
  const normalizedPhone = search ? normalizePhone(search) : '';

  const where: Prisma.OrderWhereInput = {
    ...(query.status ? { status: query.status } : {}),
    ...(search
      ? {
          OR: [
            { orderNumber: { contains: search, mode: 'insensitive' } },
            { customerName: { contains: search, mode: 'insensitive' } },
            { customerPhone: { contains: search } },
            ...(normalizedPhone && normalizedPhone !== search
              ? [{ customerPhone: { contains: normalizedPhone } }]
              : []),
          ],
        }
      : {}),
  };

  const [total, orders] = await prisma.$transaction([
    prisma.order.count({ where }),
    prisma.order.findMany({
      where,
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      ...toSkipTake(query.page, query.limit),
      select: {
        id: true,
        orderNumber: true,
        createdAt: true,
        customerName: true,
        customerPhone: true,
        grandTotal: true,
        courierName: true,
        courierServiceName: true,
        isFallbackShipping: true,
        status: true,
        trackingNumber: true,
      },
    }),
  ]);

  return { items: orders, meta: buildPaginationMeta(query.page, query.limit, total) };
}

export async function getAdminOrder(id: string) {
  const order = await prisma.order.findUnique({
    where: { id },
    include: {
      items: { orderBy: { id: 'asc' } },
      statusHistory: { orderBy: { createdAt: 'asc' } },
    },
  });
  if (!order) {
    throw HttpError.notFound('Pesanan tidak ditemukan');
  }
  return order;
}

/** PATCH /admin/orders/:id/status — hanya PROCESSING, COMPLETED, CANCELLED. */
export async function updateOrderStatus(id: string, input: UpdateOrderStatusInput) {
  if (!ADMIN_SETTABLE_STATUSES.includes(input.status)) {
    throw new HttpError(
      422,
      'INVALID_STATUS_TRANSITION',
      `Status "${STATUS_LABELS[input.status]}" tidak dapat diset secara manual`,
    );
  }

  const order = await prisma.order.findUnique({
    where: { id },
    select: { id: true, status: true, orderNumber: true },
  });
  if (!order) {
    throw HttpError.notFound('Pesanan tidak ditemukan');
  }
  if (!canTransition(order.status, input.status)) {
    throw invalidTransitionError(order.status, input.status);
  }

  const wasPaid = order.status === OrderStatus.PAID || order.status === OrderStatus.PROCESSING;
  const note =
    input.note ??
    (input.status === OrderStatus.CANCELLED && wasPaid
      ? 'Dibatalkan admin. Pengembalian dana dilakukan manual di luar sistem.'
      : null);

  const changed = await prisma.$transaction((tx) =>
    transitionOrderStatus(tx, order, input.status, StatusChangeSource.ADMIN, note),
  );
  if (!changed) {
    throw concurrentChangeError();
  }

  return getAdminOrder(id);
}

/**
 * PATCH /admin/orders/:id/tracking — input/koreksi resi manual.
 * PAID/PROCESSING → SHIPPED (lewat state machine). SHIPPED → koreksi resi (status tetap).
 */
export async function updateOrderTracking(id: string, input: UpdateTrackingInput) {
  const order = await prisma.order.findUnique({
    where: { id },
    select: {
      id: true,
      orderNumber: true,
      status: true,
      courierCode: true,
      isFallbackShipping: true,
      trackingNumber: true,
      trackingCourierCode: true,
    },
  });
  if (!order) {
    throw HttpError.notFound('Pesanan tidak ditemukan');
  }
  if (!TRACKING_INPUT_STATUSES.includes(order.status)) {
    throw new HttpError(
      422,
      'INVALID_STATUS_TRANSITION',
      'Resi hanya dapat diinput untuk pesanan berstatus Dibayar, Diproses, atau Dikirim',
    );
  }

  // Default = kurir pesanan; WAJIB dipilih jika pesanan memakai tarif flat (fallback).
  const courierCode =
    input.courierCode ?? (order.isFallbackShipping ? undefined : order.courierCode);
  if (!courierCode || !isCourierCode(courierCode)) {
    throw HttpError.validation('Kurir wajib dipilih', [
      { path: 'courierCode', message: 'Pilih kurir aktual (JNE, J&T, atau SiCepat)' },
    ]);
  }
  const { trackingNumber } = input;

  if (order.status === OrderStatus.SHIPPED) {
    const unchanged =
      order.trackingNumber === trackingNumber && order.trackingCourierCode === courierCode;
    if (!unchanged) {
      // Koreksi resi bukan transisi status (SHIPPED tetap SHIPPED), tetapi tetap dicatat di riwayat.
      await prisma.$transaction(async (tx) => {
        const result = await tx.order.updateMany({
          where: { id, status: OrderStatus.SHIPPED },
          data: { trackingNumber, trackingCourierCode: courierCode },
        });
        if (result.count === 0) {
          throw concurrentChangeError();
        }
        await tx.orderStatusHistory.create({
          data: {
            orderId: id,
            fromStatus: OrderStatus.SHIPPED,
            toStatus: OrderStatus.SHIPPED,
            source: StatusChangeSource.ADMIN,
            note: `Koreksi resi: ${order.trackingCourierCode?.toUpperCase() ?? '-'} ${order.trackingNumber ?? '-'} → ${courierCode.toUpperCase()} ${trackingNumber}`,
          },
        });
      });
    }
  } else {
    const changed = await prisma.$transaction((tx) =>
      transitionOrderStatus(
        tx,
        order,
        OrderStatus.SHIPPED,
        StatusChangeSource.ADMIN,
        `Resi ${courierCode.toUpperCase()} ${trackingNumber}`,
        { trackingNumber, trackingCourierCode: courierCode },
      ),
    );
    if (!changed) {
      throw concurrentChangeError();
    }
  }

  // Hapus cache tracking resi lama (dan resi baru agar data pertama selalu segar).
  if (order.trackingNumber && order.trackingCourierCode) {
    invalidateTrackingCache(order.trackingCourierCode, order.trackingNumber);
  }
  invalidateTrackingCache(courierCode, trackingNumber);

  return getAdminOrder(id);
}
