import { PRODUCT_IMAGE_URL_PREFIX } from '../../config/constants';
import { HttpError } from '../../lib/http-error';
import { prisma } from '../../lib/prisma';
import { deleteProductImageFiles, deleteUploadedFiles } from '../../middlewares/upload';
import { ensureProductExists } from './products.service';

export async function listProductImages(productId: string) {
  return prisma.productImage.findMany({
    where: { productId },
    orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }],
  });
}

/** Simpan gambar hasil upload multer; gambar baru ditaruh di urutan terakhir. */
export async function addProductImages(productId: string, files: Express.Multer.File[]) {
  if (files.length === 0) {
    throw HttpError.validation('Pilih minimal 1 gambar', [
      { path: 'images', message: 'Pilih minimal 1 gambar' },
    ]);
  }

  try {
    const product = await ensureProductExists(productId);
    const aggregate = await prisma.productImage.aggregate({
      where: { productId },
      _max: { sortOrder: true },
    });
    const startOrder = (aggregate._max.sortOrder ?? -1) + 1;

    await prisma.productImage.createMany({
      data: files.map((file, index) => ({
        productId,
        url: `${PRODUCT_IMAGE_URL_PREFIX}${file.filename}`,
        alt: product.name,
        sortOrder: startOrder + index,
      })),
    });
  } catch (err) {
    // Jangan tinggalkan file yatim jika penyimpanan ke DB gagal.
    await deleteUploadedFiles(files);
    throw err;
  }

  return listProductImages(productId);
}

/** Set sortOrder sesuai index; `imageIds` wajib berisi semua gambar milik produk. */
export async function reorderProductImages(productId: string, imageIds: string[]) {
  await ensureProductExists(productId);

  const images = await prisma.productImage.findMany({
    where: { productId },
    select: { id: true },
  });
  const existingIds = new Set(images.map((image) => image.id));
  const isCompleteSet =
    imageIds.length === existingIds.size && imageIds.every((id) => existingIds.has(id));

  if (!isCompleteSet) {
    throw HttpError.validation('Daftar gambar harus berisi semua gambar milik produk ini', [
      { path: 'imageIds', message: 'Daftar gambar tidak sesuai dengan gambar produk' },
    ]);
  }

  await prisma.$transaction(
    imageIds.map((id, index) =>
      prisma.productImage.update({ where: { id }, data: { sortOrder: index } }),
    ),
  );

  return listProductImages(productId);
}

/** Hapus record gambar + file fisiknya. Mengembalikan daftar gambar produk yang tersisa. */
export async function deleteProductImage(imageId: string) {
  const image = await prisma.productImage.findUnique({ where: { id: imageId } });
  if (!image) {
    throw HttpError.notFound('Gambar tidak ditemukan');
  }

  await prisma.productImage.delete({ where: { id: imageId } });
  await deleteProductImageFiles([image.url]);

  return listProductImages(image.productId);
}
