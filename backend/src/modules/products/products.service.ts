import type { Prisma } from '@prisma/client';
import { SIZE_ORDER } from '../../config/constants';
import { HttpError } from '../../lib/http-error';
import { prisma } from '../../lib/prisma';
import { buildPaginationMeta, toSkipTake, type PaginatedResult } from '../../lib/response';
import { deleteProductImageFiles } from '../../middlewares/upload';
import { slugify } from '../../utils/slug';
import type {
  AdminProductListQuery,
  CreateProductInput,
  ProductListQuery,
  UpdateProductInput,
} from './products.schema';

// ---------------------------------------------------------------
// Helper
// ---------------------------------------------------------------

/** Harga efektif varian = priceOverride ?? product.price */
export function effectivePrice(productPrice: number, priceOverride: number | null): number {
  return priceOverride ?? productPrice;
}

function sizeRank(size: string): number {
  const index = SIZE_ORDER.indexOf(size.trim().toUpperCase());
  return index === -1 ? SIZE_ORDER.length : index;
}

/** Urutkan ukuran sesuai SIZE_ORDER; ukuran tak dikenal tetap pada urutan aslinya (sort stabil). */
function sortSizes(sizes: string[]): string[] {
  return [...sizes].sort((a, b) => sizeRank(a) - sizeRank(b));
}

function unique<T>(values: T[]): T[] {
  return [...new Set(values)];
}

function resolveSlug(slug: string | undefined, name: string): string {
  const value = slug ?? slugify(name);
  if (!value) {
    throw HttpError.validation('Slug tidak dapat dibuat dari nama, isi slug secara manual', [
      { path: 'slug', message: 'Slug wajib diisi' },
    ]);
  }
  return value;
}

async function ensureCategoryExists(categoryId: string): Promise<void> {
  const category = await prisma.category.findUnique({
    where: { id: categoryId },
    select: { id: true },
  });
  if (!category) {
    throw HttpError.validation('Kategori tidak ditemukan', [
      { path: 'categoryId', message: 'Kategori tidak ditemukan' },
    ]);
  }
}

// ---------------------------------------------------------------
// Publik
// ---------------------------------------------------------------

export interface ProductSummary {
  id: string;
  name: string;
  slug: string;
  category: { name: string; slug: string };
  price: number;
  priceMax: number;
  imageUrl: string | null;
  isFeatured: boolean;
  inStock: boolean;
}

export async function listPublicProducts(
  query: ProductListQuery,
): Promise<PaginatedResult<ProductSummary>> {
  // Produk tampil di toko jika aktif & punya minimal 1 varian aktif.
  const where: Prisma.ProductWhereInput = {
    isActive: true,
    variants: { some: { isActive: true } },
    ...(query.category ? { category: { slug: query.category } } : {}),
    ...(query.search ? { name: { contains: query.search, mode: 'insensitive' } } : {}),
    ...(query.featured ? { isFeatured: true } : {}),
  };

  const orderBy: Prisma.ProductOrderByWithRelationInput[] =
    query.sort === 'price_asc'
      ? [{ price: 'asc' }, { createdAt: 'desc' }, { id: 'asc' }]
      : query.sort === 'price_desc'
        ? [{ price: 'desc' }, { createdAt: 'desc' }, { id: 'asc' }]
        : [{ createdAt: 'desc' }, { id: 'asc' }];

  const [total, products] = await prisma.$transaction([
    prisma.product.count({ where }),
    prisma.product.findMany({
      where,
      orderBy,
      ...toSkipTake(query.page, query.limit),
      include: {
        category: { select: { name: true, slug: true } },
        images: { orderBy: { sortOrder: 'asc' }, take: 1, select: { url: true } },
        variants: { where: { isActive: true }, select: { stock: true, priceOverride: true } },
      },
    }),
  ]);

  const items = products.map((product): ProductSummary => {
    const prices = product.variants.map((variant) =>
      effectivePrice(product.price, variant.priceOverride),
    );
    return {
      id: product.id,
      name: product.name,
      slug: product.slug,
      category: product.category,
      price: prices.length ? Math.min(...prices) : product.price,
      priceMax: prices.length ? Math.max(...prices) : product.price,
      imageUrl: product.images[0]?.url ?? null,
      isFeatured: product.isFeatured,
      inStock: product.variants.some((variant) => variant.stock > 0),
    };
  });

  return { items, meta: buildPaginationMeta(query.page, query.limit, total) };
}

export async function getPublicProductBySlug(slug: string) {
  const product = await prisma.product.findFirst({
    where: { slug, isActive: true },
    include: {
      category: { select: { name: true, slug: true } },
      images: {
        orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }],
        select: { id: true, url: true, alt: true },
      },
      variants: {
        where: { isActive: true },
        orderBy: { createdAt: 'asc' },
        select: {
          id: true,
          size: true,
          color: true,
          sku: true,
          stock: true,
          priceOverride: true,
        },
      },
    },
  });

  if (!product || product.variants.length === 0) {
    throw HttpError.notFound('Produk tidak ditemukan');
  }

  const variants = [...product.variants]
    .sort((a, b) => sizeRank(a.size) - sizeRank(b.size))
    .map((variant) => ({
      id: variant.id,
      size: variant.size,
      color: variant.color,
      sku: variant.sku,
      stock: variant.stock,
      price: effectivePrice(product.price, variant.priceOverride),
    }));
  const prices = variants.map((variant) => variant.price);

  return {
    id: product.id,
    name: product.name,
    slug: product.slug,
    description: product.description,
    category: product.category,
    price: Math.min(...prices),
    priceMax: Math.max(...prices),
    weightGram: product.weightGram,
    isFeatured: product.isFeatured,
    images: product.images,
    variants,
    sizes: sortSizes(unique(variants.map((variant) => variant.size))),
    colors: unique(variants.map((variant) => variant.color)),
  };
}

// ---------------------------------------------------------------
// Admin
// ---------------------------------------------------------------

export async function listAdminProducts(query: AdminProductListQuery) {
  const where: Prisma.ProductWhereInput = {
    ...(query.search ? { name: { contains: query.search, mode: 'insensitive' } } : {}),
    ...(query.categoryId ? { categoryId: query.categoryId } : {}),
    ...(query.isActive !== undefined ? { isActive: query.isActive } : {}),
  };

  const [total, products] = await prisma.$transaction([
    prisma.product.count({ where }),
    prisma.product.findMany({
      where,
      orderBy: [{ createdAt: 'desc' }, { id: 'asc' }],
      ...toSkipTake(query.page, query.limit),
      include: {
        category: { select: { id: true, name: true } },
        images: { orderBy: { sortOrder: 'asc' }, take: 1, select: { url: true } },
        variants: { select: { stock: true } },
      },
    }),
  ]);

  const items = products.map((product) => ({
    id: product.id,
    name: product.name,
    slug: product.slug,
    category: product.category,
    price: product.price,
    weightGram: product.weightGram,
    totalStock: product.variants.reduce((sum, variant) => sum + variant.stock, 0),
    variantCount: product.variants.length,
    imageUrl: product.images[0]?.url ?? null,
    isActive: product.isActive,
    isFeatured: product.isFeatured,
    updatedAt: product.updatedAt,
  }));

  return { items, meta: buildPaginationMeta(query.page, query.limit, total) };
}

export async function getAdminProduct(id: string) {
  const product = await prisma.product.findUnique({
    where: { id },
    include: {
      category: { select: { id: true, name: true, slug: true } },
      variants: { orderBy: { createdAt: 'asc' } },
      images: { orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }] },
    },
  });
  if (!product) {
    throw HttpError.notFound('Produk tidak ditemukan');
  }
  return product;
}

export async function ensureProductExists(id: string): Promise<{ id: string; name: string }> {
  const product = await prisma.product.findUnique({
    where: { id },
    select: { id: true, name: true },
  });
  if (!product) {
    throw HttpError.notFound('Produk tidak ditemukan');
  }
  return product;
}

export async function createProduct(input: CreateProductInput) {
  await ensureCategoryExists(input.categoryId);

  const product = await prisma.product.create({
    data: {
      name: input.name,
      slug: resolveSlug(input.slug, input.name),
      categoryId: input.categoryId,
      description: input.description,
      price: input.price,
      weightGram: input.weightGram,
      isFeatured: input.isFeatured,
      isActive: input.isActive,
      variants: {
        create: input.variants.map((variant) => ({
          size: variant.size,
          color: variant.color,
          sku: variant.sku ?? null,
          stock: variant.stock,
          priceOverride: variant.priceOverride ?? null,
          isActive: variant.isActive,
        })),
      },
    },
    select: { id: true },
  });

  return getAdminProduct(product.id);
}

export async function updateProduct(id: string, input: UpdateProductInput) {
  await ensureProductExists(id);
  if (input.categoryId) {
    await ensureCategoryExists(input.categoryId);
  }

  await prisma.product.update({
    where: { id },
    data: {
      name: input.name,
      slug: input.slug,
      categoryId: input.categoryId,
      description: input.description,
      price: input.price,
      weightGram: input.weightGram,
      isFeatured: input.isFeatured,
      isActive: input.isActive,
    },
  });

  return getAdminProduct(id);
}

export async function deleteProduct(id: string): Promise<void> {
  await ensureProductExists(id);

  const orderedCount = await prisma.orderItem.count({ where: { productId: id } });
  if (orderedCount > 0) {
    throw HttpError.conflict(
      'Produk sudah pernah dipesan sehingga tidak dapat dihapus. Nonaktifkan produk sebagai gantinya.',
    );
  }

  const images = await prisma.productImage.findMany({
    where: { productId: id },
    select: { url: true },
  });

  // Varian & gambar ikut terhapus (onDelete: Cascade).
  await prisma.product.delete({ where: { id } });
  await deleteProductImageFiles(images.map((image) => image.url));
}
