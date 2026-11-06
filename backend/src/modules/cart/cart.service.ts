import { prisma } from '../../lib/prisma';
import { effectivePrice } from '../products/products.service';
import type { CartItemInput } from './cart.schema';

export type CartLineStatus = 'OK' | 'QUANTITY_ADJUSTED' | 'OUT_OF_STOCK' | 'UNAVAILABLE';

export interface CartLine {
  variantId: string;
  productId: string | null;
  productName: string | null;
  slug: string | null;
  size: string | null;
  color: string | null;
  sku: string | null;
  imageUrl: string | null;
  unitPrice: number;
  weightGram: number;
  requestedQuantity: number;
  /** Jumlah yang bisa dibeli (sudah disesuaikan dengan stok). */
  quantity: number;
  stock: number;
  lineTotal: number;
  status: CartLineStatus;
}

export interface ResolvedCart {
  items: CartLine[];
  /** Hanya item OK & QUANTITY_ADJUSTED yang dihitung. */
  subtotal: number;
  totalWeightGram: number;
  /** true hanya jika semua item OK. */
  isValid: boolean;
}

/**
 * Hitung ulang harga, berat, dan ketersediaan stok isi keranjang dari DB.
 * Server adalah sumber kebenaran harga — harga dari client tidak pernah dipakai.
 */
export async function resolveCart(items: CartItemInput[]): Promise<ResolvedCart> {
  const variants = await prisma.productVariant.findMany({
    where: { id: { in: items.map((item) => item.variantId) } },
    include: {
      product: {
        select: {
          id: true,
          name: true,
          slug: true,
          price: true,
          weightGram: true,
          isActive: true,
          images: { orderBy: { sortOrder: 'asc' }, take: 1, select: { url: true } },
        },
      },
    },
  });
  const variantById = new Map(variants.map((variant) => [variant.id, variant]));

  const lines = items.map((item): CartLine => {
    const variant = variantById.get(item.variantId);

    if (!variant) {
      return {
        variantId: item.variantId,
        productId: null,
        productName: null,
        slug: null,
        size: null,
        color: null,
        sku: null,
        imageUrl: null,
        unitPrice: 0,
        weightGram: 0,
        requestedQuantity: item.quantity,
        quantity: 0,
        stock: 0,
        lineTotal: 0,
        status: 'UNAVAILABLE',
      };
    }

    const { product } = variant;
    const unitPrice = effectivePrice(product.price, variant.priceOverride);
    const available = variant.isActive && product.isActive;
    const stock = Math.max(0, variant.stock);

    let status: CartLineStatus;
    let quantity: number;
    if (!available) {
      status = 'UNAVAILABLE';
      quantity = 0;
    } else if (stock <= 0) {
      status = 'OUT_OF_STOCK';
      quantity = 0;
    } else if (stock < item.quantity) {
      status = 'QUANTITY_ADJUSTED';
      quantity = stock;
    } else {
      status = 'OK';
      quantity = item.quantity;
    }

    return {
      variantId: variant.id,
      productId: product.id,
      productName: product.name,
      slug: product.slug,
      size: variant.size,
      color: variant.color,
      sku: variant.sku,
      imageUrl: product.images[0]?.url ?? null,
      unitPrice,
      weightGram: product.weightGram,
      requestedQuantity: item.quantity,
      quantity,
      stock: available ? stock : 0,
      lineTotal: unitPrice * quantity,
      status,
    };
  });

  return {
    items: lines,
    subtotal: lines.reduce((sum, line) => sum + line.lineTotal, 0),
    totalWeightGram: lines.reduce((sum, line) => sum + line.weightGram * line.quantity, 0),
    isValid: lines.every((line) => line.status === 'OK'),
  };
}
