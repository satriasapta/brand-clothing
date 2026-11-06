import { OrderStatus, StatusChangeSource } from '@prisma/client';
import {
  ORDER_EXPIRE_BATCH_SIZE,
  ORDER_EXPIRE_GRACE_MS,
  ORDER_EXPIRE_JOB_INTERVAL_MS,
} from '../config/constants';
import { logger } from '../lib/logger';
import { prisma } from '../lib/prisma';
import { transitionOrderStatus } from '../utils/order-status';

let timer: NodeJS.Timeout | null = null;
let running = false;

/**
 * Ubah pesanan PENDING_PAYMENT yang lewat `expiresAt` + 15 menit menjadi EXPIRED (stok kembali).
 * Menangani pembeli yang tidak pernah memilih metode pembayaran (Midtrans tidak mengirim notifikasi).
 */
export async function expirePendingOrders(now: Date = new Date()): Promise<number> {
  const threshold = new Date(now.getTime() - ORDER_EXPIRE_GRACE_MS);
  const orders = await prisma.order.findMany({
    where: { status: OrderStatus.PENDING_PAYMENT, expiresAt: { lt: threshold } },
    orderBy: { expiresAt: 'asc' },
    take: ORDER_EXPIRE_BATCH_SIZE,
    select: { id: true, status: true, orderNumber: true },
  });

  let expiredCount = 0;
  for (const order of orders) {
    try {
      const changed = await prisma.$transaction((tx) =>
        transitionOrderStatus(
          tx,
          order,
          OrderStatus.EXPIRED,
          StatusChangeSource.JOB,
          'Batas waktu pembayaran habis',
        ),
      );
      if (changed) expiredCount += 1;
    } catch (err) {
      logger.error({ err, orderNumber: order.orderNumber }, 'Job expire: gagal memproses pesanan');
    }
  }

  if (expiredCount > 0) {
    logger.info({ expiredCount }, 'Job expire: pesanan menjadi EXPIRED dan stok dikembalikan');
  }
  return expiredCount;
}

async function runOnce(): Promise<void> {
  if (running) return;
  running = true;
  try {
    await expirePendingOrders();
  } catch (err) {
    logger.error({ err }, 'Job expire: gagal dijalankan');
  } finally {
    running = false;
  }
}

/** Dimulai dari server.ts: jalan sekali saat start, lalu tiap 15 menit. */
export function startExpirePendingOrdersJob(): void {
  if (timer) return;
  void runOnce();
  timer = setInterval(() => void runOnce(), ORDER_EXPIRE_JOB_INTERVAL_MS);
  timer.unref();
  logger.info('Job expire pesanan dijadwalkan tiap 15 menit');
}

export function stopExpirePendingOrdersJob(): void {
  if (timer) {
    clearInterval(timer);
    timer = null;
  }
}
