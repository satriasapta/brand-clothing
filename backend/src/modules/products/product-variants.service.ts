import { HttpError } from '../../lib/http-error';
import { prisma } from '../../lib/prisma';
import type { UpdateVariantInput, VariantInput } from './products.schema';
import { ensureProductExists } from './products.service';

async function ensureVariantExists(variantId: string) {
  const variant = await prisma.productVariant.findUnique({ where: { id: variantId } });
  if (!variant) {
    throw HttpError.notFound('Varian tidak ditemukan');
  }
  return variant;
}

export async function createVariant(productId: string, input: VariantInput) {
  await ensureProductExists(productId);

  return prisma.productVariant.create({
    data: {
      productId,
      size: input.size,
      color: input.color,
      sku: input.sku ?? null,
      stock: input.stock,
      priceOverride: input.priceOverride ?? null,
      isActive: input.isActive,
    },
  });
}

export async function updateVariant(variantId: string, input: UpdateVariantInput) {
  await ensureVariantExists(variantId);

  return prisma.productVariant.update({
    where: { id: variantId },
    data: {
      size: input.size,
      color: input.color,
      sku: input.sku,
      stock: input.stock,
      priceOverride: input.priceOverride,
      isActive: input.isActive,
    },
  });
}

export async function deleteVariant(variantId: string): Promise<void> {
  await ensureVariantExists(variantId);

  const orderedCount = await prisma.orderItem.count({ where: { variantId } });
  if (orderedCount > 0) {
    throw HttpError.conflict(
      'Varian sudah pernah dipesan sehingga tidak dapat dihapus. Nonaktifkan varian sebagai gantinya.',
    );
  }

  await prisma.productVariant.delete({ where: { id: variantId } });
}
