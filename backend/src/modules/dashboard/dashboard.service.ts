import { OrderStatus, type Prisma } from '@prisma/client';
import { PAID_STATUSES, TO_PROCESS_STATUSES } from '../../config/constants';
import { prisma } from '../../lib/prisma';
import { startOfTodayWIB, subtractDays } from '../../utils/date';
import type { DashboardRange } from './dashboard.schema';

const RECENT_ORDERS_LIMIT = 5;

function rangeStart(range: DashboardRange, now: Date): Date | null {
  switch (range) {
    case 'today':
      return startOfTodayWIB(now);
    case '7d':
      return subtractDays(now, 7);
    case '30d':
      return subtractDays(now, 30);
    case 'all':
      return null;
  }
}

export async function getDashboardSummary(range: DashboardRange) {
  const from = rangeStart(range, new Date());
  const createdAtFilter: Prisma.OrderWhereInput = from ? { createdAt: { gte: from } } : {};

  const [totalOrders, paidAggregate, toProcess, awaitingPayment, recentOrders] =
    await prisma.$transaction([
      prisma.order.count({ where: createdAtFilter }),
      prisma.order.aggregate({
        where: { ...createdAtFilter, status: { in: PAID_STATUSES } },
        _count: { _all: true },
        _sum: { subtotal: true, grandTotal: true },
      }),
      // toProcess & awaitingPayment tidak terpengaruh rentang waktu.
      prisma.order.count({ where: { status: { in: TO_PROCESS_STATUSES } } }),
      prisma.order.count({ where: { status: OrderStatus.PENDING_PAYMENT } }),
      prisma.order.findMany({
        orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
        take: RECENT_ORDERS_LIMIT,
        select: {
          id: true,
          orderNumber: true,
          customerName: true,
          grandTotal: true,
          status: true,
          createdAt: true,
        },
      }),
    ]);

  return {
    range,
    totalOrders,
    paidOrders: paidAggregate._count._all,
    totalSales: paidAggregate._sum.subtotal ?? 0,
    totalGross: paidAggregate._sum.grandTotal ?? 0,
    toProcess,
    awaitingPayment,
    recentOrders,
  };
}
