import { HttpError } from '../../lib/http-error';
import { prisma } from '../../lib/prisma';

const courierSelect = { code: true, name: true, isActive: true, sortOrder: true } as const;

export async function listCouriers() {
  return prisma.courier.findMany({
    orderBy: [{ sortOrder: 'asc' }, { code: 'asc' }],
    select: courierSelect,
  });
}

/** Kode kurir yang sedang aktif (untuk filter opsi ongkir). */
export async function getActiveCourierCodes(): Promise<Set<string>> {
  const couriers = await prisma.courier.findMany({
    where: { isActive: true },
    select: { code: true },
  });
  return new Set(couriers.map((courier) => courier.code));
}

export async function findCourierByCode(code: string) {
  return prisma.courier.findUnique({ where: { code } });
}

export async function updateCourier(code: string, isActive: boolean) {
  return prisma.$transaction(async (tx) => {
    const courier = await tx.courier.findUnique({ where: { code } });
    if (!courier) {
      throw HttpError.notFound('Kurir tidak ditemukan');
    }

    if (!isActive && courier.isActive) {
      const activeCount = await tx.courier.count({ where: { isActive: true } });
      if (activeCount <= 1) {
        throw new HttpError(
          422,
          'LAST_ACTIVE_COURIER',
          'Minimal harus ada 1 kurir aktif',
        );
      }
    }

    return tx.courier.update({
      where: { code },
      data: { isActive },
      select: courierSelect,
    });
  });
}
