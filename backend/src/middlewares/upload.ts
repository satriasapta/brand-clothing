import { randomBytes } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import multer from 'multer';
import {
  ALLOWED_IMAGE_MIME_TYPES,
  MAX_IMAGES_PER_UPLOAD,
  PRODUCT_IMAGE_SUBDIR,
  PRODUCT_IMAGE_URL_PREFIX,
} from '../config/constants';
import { env } from '../config/env';
import { HttpError } from '../lib/http-error';
import { logger } from '../lib/logger';

export const UPLOAD_ROOT_DIR = path.resolve(process.cwd(), env.UPLOAD_DIR);
export const PRODUCT_IMAGES_DIR = path.join(UPLOAD_ROOT_DIR, PRODUCT_IMAGE_SUBDIR);

export function ensureUploadDirs(): void {
  fs.mkdirSync(PRODUCT_IMAGES_DIR, { recursive: true });
}

/** ID acak bergaya cuid untuk nama file (tanpa dependency tambahan). */
function generateFileId(): string {
  return `c${Date.now().toString(36)}${randomBytes(8).toString('hex')}`;
}

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    cb(null, PRODUCT_IMAGES_DIR);
  },
  filename: (_req, file, cb) => {
    const ext = ALLOWED_IMAGE_MIME_TYPES[file.mimetype];
    cb(null, `${generateFileId()}.${ext}`);
  },
});

/** Multer untuk field `images`: JPG/PNG/WEBP, maks MAX_UPLOAD_MB per file, maks 8 file. */
export const uploadProductImages = multer({
  storage,
  limits: {
    fileSize: env.MAX_UPLOAD_MB * 1024 * 1024,
    files: MAX_IMAGES_PER_UPLOAD,
  },
  fileFilter: (_req, file, cb) => {
    if (Object.hasOwn(ALLOWED_IMAGE_MIME_TYPES, file.mimetype)) {
      cb(null, true);
      return;
    }
    const message = 'Format gambar harus JPG, PNG, atau WEBP';
    cb(HttpError.validation(message, [{ path: 'images', message }]));
  },
}).array('images', MAX_IMAGES_PER_UPLOAD);

/** Path fisik file dari URL relatif `/uploads/products/{file}` (basename saja → aman dari path traversal). */
export function productImagePathFromUrl(url: string): string | null {
  if (!url.startsWith(PRODUCT_IMAGE_URL_PREFIX)) return null;
  const fileName = path.basename(url);
  if (!fileName || fileName === '.' || fileName === '..') return null;
  return path.join(PRODUCT_IMAGES_DIR, fileName);
}

async function removeFile(filePath: string): Promise<void> {
  try {
    await fs.promises.unlink(filePath);
  } catch (err) {
    if ((err as NodeJS.ErrnoException).code !== 'ENOENT') {
      logger.warn({ err, filePath }, 'Gagal menghapus file gambar');
    }
  }
}

export async function deleteProductImageFiles(urls: string[]): Promise<void> {
  await Promise.all(
    urls
      .map((url) => productImagePathFromUrl(url))
      .filter((filePath): filePath is string => filePath !== null)
      .map((filePath) => removeFile(filePath)),
  );
}

export async function deleteUploadedFiles(files: Express.Multer.File[]): Promise<void> {
  await Promise.all(files.map((file) => removeFile(file.path)));
}
