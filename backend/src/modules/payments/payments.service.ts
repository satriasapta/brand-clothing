import { OrderStatus, Prisma, StatusChangeSource } from '@prisma/client';
import { z } from 'zod';
import { verifySignature } from '../../integrations/midtrans.client';
import { HttpError } from '../../lib/http-error';
import { logger } from '../../lib/logger';
import { prisma } from '../../lib/prisma';
import { canTransition, transitionOrderStatus } from '../../utils/order-status';

// Field notifikasi Midtrans yang dipakai. Payload mentah tetap disimpan utuh.
const notificationSchema = z.object({
  order_id: z.string().min(1),
  status_code: z.union([z.string(), z.number()]).transform(String),
  gross_amount: z.union([z.string(), z.number()]).transform(String),
  signature_key: z.string().min(1),
  transaction_status: z.string().min(1),
  fraud_status: z.string().nullish(),
  payment_type: z.string().nullish(),
  transaction_id: z.string().nullish(),
});

type MidtransNotification = z.output<typeof notificationSchema>;

type StatusDecision =
  | { kind: 'transition'; to: OrderStatus }
  | { kind: 'pending' }
  | { kind: 'challenge' }
  | { kind: 'ignore'; reason: string };

/** Pemetaan transaction_status Midtrans → status pesanan (CONTEXT.md 2.4). */
function decideStatus(notification: MidtransNotification): StatusDecision {
  switch (notification.transaction_status) {
    case 'settlement':
      return { kind: 'transition', to: OrderStatus.PAID };
    case 'capture':
      if (notification.fraud_status === 'accept') {
        return { kind: 'transition', to: OrderStatus.PAID };
      }
      if (notification.fraud_status === 'challenge') {
        return { kind: 'challenge' };
      }
      return { kind: 'ignore', reason: `capture dengan fraud_status=${notification.fraud_status}` };
    case 'pending':
      return { kind: 'pending' };
    case 'deny':
    case 'cancel':
    case 'failure':
      return { kind: 'transition', to: OrderStatus.CANCELLED };
    case 'expire':
      return { kind: 'transition', to: OrderStatus.EXPIRED };
    case 'refund':
    case 'partial_refund':
    case 'chargeback':
    case 'partial_chargeback':
      return { kind: 'ignore', reason: 'refund/chargeback di luar scope sistem' };
    default:
      return { kind: 'ignore', reason: 'transaction_status tidak dikenal' };
  }
}

/** Proses notifikasi Midtrans (CONTEXT.md 2.2). Idempoten terhadap notifikasi ganda. */
export async function handleMidtransNotification(rawPayload: unknown): Promise<void> {
  const notification = notificationSchema.parse(rawPayload);

  // 2. Hitung signature & simpan payload mentah.
  const signatureValid = verifySignature({
    orderId: notification.order_id,
    statusCode: notification.status_code,
    grossAmount: notification.gross_amount,
    signatureKey: notification.signature_key,
  });

  const order = await prisma.order.findUnique({
    where: { orderNumber: notification.order_id },
    select: { id: true, status: true, orderNumber: true, grandTotal: true },
  });

  await prisma.paymentNotification.create({
    data: {
      orderId: order?.id ?? null,
      orderNumber: notification.order_id,
      transactionStatus: notification.transaction_status,
      fraudStatus: notification.fraud_status ?? null,
      statusCode: notification.status_code,
      grossAmount: notification.gross_amount,
      signatureValid,
      payload: rawPayload as Prisma.InputJsonValue,
    },
  });

  const logContext = {
    orderNumber: notification.order_id,
    transactionStatus: notification.transaction_status,
    fraudStatus: notification.fraud_status ?? null,
  };

  // 3. Signature salah → 403.
  if (!signatureValid) {
    logger.warn(logContext, 'Webhook Midtrans: signature tidak valid');
    throw new HttpError(403, 'INVALID_SIGNATURE', 'Signature tidak valid');
  }

  // 4. Pesanan tidak ada → 404.
  if (!order) {
    logger.warn(logContext, 'Webhook Midtrans: pesanan tidak ditemukan');
    throw HttpError.notFound('Pesanan tidak ditemukan');
  }

  // 5. Validasi nominal.
  if (Math.round(Number(notification.gross_amount)) !== order.grandTotal) {
    logger.error(
      { ...logContext, grossAmount: notification.gross_amount, grandTotal: order.grandTotal },
      'Webhook Midtrans: nominal tidak sama dengan grandTotal, status tidak diubah',
    );
    return;
  }

  const paymentData: Prisma.OrderUpdateManyMutationInput = {
    midtransTransactionStatus: notification.transaction_status,
    ...(notification.payment_type ? { paymentType: notification.payment_type } : {}),
    ...(notification.transaction_id ? { midtransTransactionId: notification.transaction_id } : {}),
  };

  // 6. Petakan status.
  const decision = decideStatus(notification);

  if (decision.kind === 'pending' || decision.kind === 'challenge') {
    if (decision.kind === 'challenge') {
      logger.warn(logContext, 'Webhook Midtrans: capture fraud_status=challenge, status tetap PENDING_PAYMENT');
    }
    // Tetap PENDING_PAYMENT, simpan info pembayaran (paymentType, dll.).
    await prisma.order.updateMany({
      where: { id: order.id, status: OrderStatus.PENDING_PAYMENT },
      data: paymentData,
    });
    return;
  }

  if (decision.kind === 'ignore') {
    logger.info({ ...logContext, reason: decision.reason }, 'Webhook Midtrans: diabaikan');
    return;
  }

  // 7. Idempoten: status sama / transisi tidak diizinkan → abaikan.
  if (order.status === decision.to) {
    logger.info(logContext, 'Webhook Midtrans: notifikasi ganda, diabaikan');
    return;
  }
  if (!canTransition(order.status, decision.to)) {
    if (decision.to === OrderStatus.PAID) {
      logger.warn(
        { ...logContext, currentStatus: order.status },
        'Webhook Midtrans: pembayaran diterima untuk pesanan yang tidak bisa menjadi PAID (perlu dicek admin, refund manual)',
      );
    } else {
      logger.info(
        { ...logContext, currentStatus: order.status, targetStatus: decision.to },
        'Webhook Midtrans: transisi tidak diizinkan, diabaikan',
      );
    }
    return;
  }

  // 8. Jalankan transisi + efek samping dalam satu transaksi.
  const changed = await prisma.$transaction((tx) =>
    transitionOrderStatus(
      tx,
      order,
      decision.to,
      StatusChangeSource.WEBHOOK,
      `Midtrans: ${notification.transaction_status}${notification.payment_type ? ` (${notification.payment_type})` : ''}`,
      paymentData,
    ),
  );

  if (changed) {
    logger.info({ ...logContext, from: order.status, to: decision.to }, 'Webhook Midtrans: status pesanan diperbarui');
  } else {
    logger.info(logContext, 'Webhook Midtrans: status sudah berubah oleh proses lain, diabaikan');
  }
}
