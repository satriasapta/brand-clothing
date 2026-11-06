import { Prisma } from '@prisma/client';
import type { ErrorRequestHandler } from 'express';
import multer from 'multer';
import { ZodError } from 'zod';
import { HttpError, type ValidationDetail } from '../lib/http-error';
import { logger } from '../lib/logger';
import { env } from '../config/env';

function zodIssuesToDetails(error: ZodError): ValidationDetail[] {
  return error.issues.map((issue) => ({
    path: issue.path.map(String).join('.'),
    message: issue.message,
  }));
}

function uniqueConflictMessage(target: string): { path: string; message: string } {
  if (target.includes('slug')) return { path: 'slug', message: 'Slug sudah dipakai' };
  if (target.includes('sku')) return { path: 'sku', message: 'SKU sudah dipakai' };
  if (target.includes('size') || target.includes('color')) {
    return { path: 'size', message: 'Kombinasi ukuran dan warna sudah ada pada produk ini' };
  }
  if (target.includes('email')) return { path: 'email', message: 'Email sudah dipakai' };
  return { path: '', message: 'Data sudah ada' };
}

const MULTER_MESSAGES: Partial<Record<multer.ErrorCode, string>> = {
  LIMIT_FILE_SIZE: `Ukuran file maksimal ${env.MAX_UPLOAD_MB} MB`,
  LIMIT_FILE_COUNT: 'Jumlah file melebihi batas',
  LIMIT_UNEXPECTED_FILE: 'Field file tidak dikenali (gunakan field "images")',
};

interface BodyParserError {
  type: string;
  status: number;
}

function isBodyParserError(err: unknown): err is BodyParserError {
  return (
    typeof err === 'object' &&
    err !== null &&
    typeof (err as BodyParserError).type === 'string' &&
    typeof (err as BodyParserError).status === 'number'
  );
}

/** Ubah error apa pun menjadi HttpError dengan format respons seragam (CONTEXT.md 4.1). */
function toHttpError(err: unknown): HttpError {
  if (err instanceof HttpError) return err;

  if (err instanceof ZodError) {
    return HttpError.validation('Data tidak valid', zodIssuesToDetails(err));
  }

  if (err instanceof multer.MulterError) {
    const message = MULTER_MESSAGES[err.code] ?? 'Upload file gagal';
    return HttpError.validation(message, [{ path: err.field ?? 'images', message }]);
  }

  if (err instanceof Prisma.PrismaClientKnownRequestError) {
    if (err.code === 'P2002') {
      const rawTarget = err.meta?.target;
      const target = Array.isArray(rawTarget) ? rawTarget.join(',') : String(rawTarget ?? '');
      const conflict = uniqueConflictMessage(target);
      return HttpError.conflict(
        conflict.message,
        conflict.path ? [{ path: conflict.path, message: conflict.message }] : undefined,
      );
    }
    if (err.code === 'P2003') {
      return HttpError.conflict('Data masih dipakai oleh data lain');
    }
    if (err.code === 'P2025') {
      return HttpError.notFound();
    }
  }

  if (isBodyParserError(err)) {
    if (err.type === 'entity.parse.failed') {
      return HttpError.validation('Format JSON tidak valid');
    }
    if (err.type === 'entity.too.large') {
      return new HttpError(413, 'VALIDATION_ERROR', 'Ukuran data terlalu besar');
    }
    if (err.status >= 400 && err.status < 500) {
      return HttpError.validation('Permintaan tidak valid');
    }
  }

  return new HttpError(500, 'INTERNAL_ERROR', 'Terjadi kesalahan pada server');
}

export const errorHandler: ErrorRequestHandler = (err, req, res, next) => {
  if (res.headersSent) {
    next(err);
    return;
  }

  const httpError = toHttpError(err);
  const log = req.log ?? logger;

  if (!(err instanceof HttpError) && httpError.status >= 500) {
    // Error tak terduga: detail hanya di log, klien menerima pesan generik.
    log.error({ err }, 'Unhandled error');
  } else if (httpError.status >= 500) {
    // Error integrasi yang sudah ditangani (502/503) — konteksnya sudah dicatat oleh service.
    log.warn({ code: httpError.code, message: httpError.message }, 'Request error');
  } else {
    log.debug({ code: httpError.code, message: httpError.message }, 'Request error');
  }

  res.status(httpError.status).json({
    success: false,
    error: {
      code: httpError.code,
      message: httpError.message,
      ...(httpError.details !== undefined ? { details: httpError.details } : {}),
    },
  });
};
