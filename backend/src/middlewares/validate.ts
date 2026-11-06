import type { Request, RequestHandler } from 'express';
import type { z } from 'zod';
import { HttpError } from '../lib/http-error';

/**
 * Ambil route param sebagai string. Express 5 mengetik params sebagai `string | string[]`
 * (wildcard), sedangkan route di API ini hanya memakai param tunggal yang sudah divalidasi Zod.
 */
export function getParam(req: Request, name: string): string {
  const value = req.params[name];
  if (typeof value !== 'string') {
    throw HttpError.validation('Data tidak valid', [{ path: name, message: 'Parameter tidak valid' }]);
  }
  return value;
}

interface ValidationSchemas {
  body?: z.ZodType;
  query?: z.ZodType;
  params?: z.ZodType;
}

/**
 * Validasi & transformasi body/query/params dengan Zod.
 * Hasil parse menggantikan nilai aslinya; ZodError diteruskan ke errorHandler (400).
 */
export function validate(schemas: ValidationSchemas): RequestHandler {
  return (req, _res, next) => {
    if (schemas.params) {
      req.params = schemas.params.parse(req.params) as typeof req.params;
    }
    if (schemas.query) {
      // Express 5: req.query adalah getter, jadi nilai hasil parse dipasang sebagai properti instance.
      Object.defineProperty(req, 'query', {
        value: schemas.query.parse(req.query),
        writable: true,
        configurable: true,
        enumerable: true,
      });
    }
    if (schemas.body) {
      req.body = schemas.body.parse(req.body ?? {});
    }
    next();
  };
}
