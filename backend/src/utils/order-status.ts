import { OrderStatus, Prisma, StatusChangeSource } from '@prisma/client';
import { STATUS_LABELS } from '../config/constants';
import { HttpError } from '../lib/http-error';
import { logger } from '../lib/logger';

// =============================================================
// STATE MACHINE STATUS PESANAN (CONTEXT.md bab 2.4)
// Satu-satunya tempat aturan transisi status & efek sampingnya.
// =============================================================

const ALLOWED_TRANSITIONS: Record<OrderStatus, readonly OrderStatus[]> = {
  PENDING_PAYMENT: [OrderStatus.PAID, OrderStatus.EXPIRED, OrderStatus.CANCELLED],
  // Webhook settlement terlambat (kasus langka).
  EXPIRED: [OrderStatus.PAID],
  PAID: [OrderStatus.PROCESSING, OrderStatus.SHIPPED, OrderStatus.CANCELLED],
  PROCESSING: [OrderStatus.SHIPPED, OrderStatus.CANCELLED],
  SHIPPED: [OrderStatus.COMPLETED],
  COMPLETED: [],
  CANCELLED: [],
};

/** Status tujuan yang mengembalikan stok yang sudah direservasi. */
const RESTOCK_STATUSES: readonly OrderStatus[] = [OrderStatus.EXPIRED, OrderStatus.CANCELLED];

export function canTransition(from: OrderStatus, to: OrderStatus): boolean {
  return ALLOWED_TRANSITIONS[from].includes(to);
}

export function invalidTransitionError(from: OrderStatus, to: OrderStatus): HttpError {
  return new HttpError(
    422,
    'INVALID_STATUS_TRANSITION',
    `Status pesanan tidak dapat diubah dari "${STATUS_LABELS[from]}" ke "${STATUS_LABELS[to]}"`,
  );
}

export interface TransitionableOrder {
  id: string;
  status: OrderStatus;
  orderNumber?: string;
}

/**
 * Jalankan transisi status di dalam transaksi Prisma beserta efek sampingnya:
 * - PAID      : set paidAt; dari EXPIRED → stok dikurangi lagi tanpa syarat (boleh minus) + log warn.
 * - EXPIRED   : stok dikembalikan.
 * - CANCELLED : stok dikembalikan, set cancelledAt.
 * - SHIPPED   : set shippedAt (trackingNumber & trackingCourierCode lewat `extraData`).
 * - COMPLETED : set completedAt.
 * Selalu menulis OrderStatusHistory.
 *
 * Update memakai syarat `status = order.status` (optimistic lock) sehingga transisi
 * idempoten: jika status sudah berubah oleh proses lain, fungsi mengembalikan `false`
 * dan TIDAK ada efek samping (stok tidak berubah dua kali).
 *
 * @throws HttpError 422 INVALID_STATUS_TRANSITION jika transisi tidak ada di tabel.
 */
export async function transitionOrderStatus(
  tx: Prisma.TransactionClient,
  order: TransitionableOrder,
  to: OrderStatus,
  source: StatusChangeSource,
  note?: string | null,
  extraData: Prisma.OrderUpdateManyMutationInput = {},
): Promise<boolean> {
  const from = order.status;
  if (!canTransition(from, to)) {
    throw invalidTransitionError(from, to);
  }

  const now = new Date();
  const data: Prisma.OrderUpdateManyMutationInput = { ...extraData, status: to };
  if (to === OrderStatus.PAID) data.paidAt = now;
  if (to === OrderStatus.CANCELLED) data.cancelledAt = now;
  if (to === OrderStatus.COMPLETED) data.completedAt = now;
  if (to === OrderStatus.SHIPPED && !data.shippedAt) data.shippedAt = now;

  const result = await tx.order.updateMany({
    where: { id: order.id, status: from },
    data,
  });
  if (result.count === 0) {
    return false;
  }

  if (RESTOCK_STATUSES.includes(to)) {
    const items = await tx.orderItem.findMany({
      where: { orderId: order.id },
      select: { variantId: true, quantity: true },
      orderBy: { variantId: 'asc' },
    });
    for (const item of items) {
      await tx.productVariant.update({
        where: { id: item.variantId },
        data: { stock: { increment: item.quantity } },
      });
    }
  }

  if (to === OrderStatus.PAID && from === OrderStatus.EXPIRED) {
    const items = await tx.orderItem.findMany({
      where: { orderId: order.id },
      select: { variantId: true, quantity: true },
      orderBy: { variantId: 'asc' },
    });
    for (const item of items) {
      await tx.productVariant.update({
        where: { id: item.variantId },
        data: { stock: { decrement: item.quantity } },
      });
    }
    logger.warn(
      { orderId: order.id, orderNumber: order.orderNumber },
      'Pembayaran diterima untuk pesanan EXPIRED: stok dikurangi lagi tanpa syarat (bisa minus), mohon dicek admin',
    );
  }

  await tx.orderStatusHistory.create({
    data: {
      orderId: order.id,
      fromStatus: from,
      toStatus: to,
      source,
      note: note ?? null,
    },
  });

  return true;
}
