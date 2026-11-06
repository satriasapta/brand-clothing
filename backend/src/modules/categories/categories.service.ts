import { HttpError } from '../../lib/http-error';
import { prisma } from '../../lib/prisma';
import { slugify } from '../../utils/slug';
import type { CreateCategoryInput, UpdateCategoryInput } from './categories.schema';

function resolveSlug(slug: string | undefined, name: string): string {
  const value = slug ?? slugify(name);
  if (!value) {
    throw HttpError.validation('Slug tidak dapat dibuat dari nama, isi slug secara manual', [
      { path: 'slug', message: 'Slug wajib diisi' },
    ]);
  }
  return value;
}

// ---------------------------------------------------------------
// Publik
// ---------------------------------------------------------------

export async function listPublicCategories() {
  return prisma.category.findMany({
    orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
    select: { id: true, name: true, slug: true },
  });
}

// ---------------------------------------------------------------
// Admin
// ---------------------------------------------------------------

export async function listAdminCategories() {
  const categories = await prisma.category.findMany({
    orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
    include: { _count: { select: { products: true } } },
  });

  return categories.map(({ _count, ...category }) => ({
    ...category,
    productCount: _count.products,
  }));
}

export async function createCategory(input: CreateCategoryInput) {
  return prisma.category.create({
    data: {
      name: input.name,
      slug: resolveSlug(input.slug, input.name),
      sortOrder: input.sortOrder,
    },
  });
}

export async function updateCategory(id: string, input: UpdateCategoryInput) {
  const existing = await prisma.category.findUnique({ where: { id }, select: { id: true } });
  if (!existing) {
    throw HttpError.notFound('Kategori tidak ditemukan');
  }

  return prisma.category.update({
    where: { id },
    data: {
      name: input.name,
      slug: input.slug,
      sortOrder: input.sortOrder,
    },
  });
}

export async function deleteCategory(id: string): Promise<void> {
  const category = await prisma.category.findUnique({
    where: { id },
    include: { _count: { select: { products: true } } },
  });
  if (!category) {
    throw HttpError.notFound('Kategori tidak ditemukan');
  }
  if (category._count.products > 0) {
    throw HttpError.conflict('Kategori masih memiliki produk sehingga tidak dapat dihapus');
  }

  await prisma.category.delete({ where: { id } });
}
