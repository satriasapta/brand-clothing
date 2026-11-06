import type { RequestHandler } from 'express';
import { HttpError } from '../lib/http-error';

export const notFound: RequestHandler = (_req, _res, next) => {
  next(HttpError.notFound('Endpoint tidak ditemukan'));
};
