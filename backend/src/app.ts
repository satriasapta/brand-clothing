import cookieParser from 'cookie-parser';
import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import { pinoHttp } from 'pino-http';
import { z } from 'zod';
import { API_PREFIX } from './config/constants';
import { apiDocsEnabled, env } from './config/env';
import { createApiDocsRouter } from './lib/api-docs';
import { logger } from './lib/logger';
import { errorHandler } from './middlewares/error-handler';
import { notFound } from './middlewares/not-found';
import { UPLOAD_ROOT_DIR } from './middlewares/upload';
import { apiRouter } from './routes';

// Pesan validasi Zod bawaan dalam Bahasa Indonesia.
z.config(z.locales.id());

export const app = express();

// Di belakang Nginx (1 hop) → IP klien asli untuk rate limit & log.
app.set('trust proxy', 1);
app.disable('x-powered-by');

app.use(
  helmet({
    // Gambar /uploads boleh dimuat dari origin frontend.
    crossOriginResourcePolicy: { policy: 'cross-origin' },
  }),
);

app.use(
  cors({
    origin: env.CORS_ORIGIN.split(',').map((origin) => origin.trim()),
    credentials: true,
  }),
);

app.use(
  pinoHttp({
    logger,
    autoLogging: {
      ignore: (req) => req.url === `${API_PREFIX}/health` || (req.url ?? '').startsWith('/api/docs'),
    },
    customLogLevel: (_req, res, err) => {
      if (err || res.statusCode >= 500) return 'error';
      if (res.statusCode >= 400) return 'warn';
      return 'info';
    },
    serializers: {
      req: (req: { id: unknown; method: string; url: string }) => ({
        id: req.id,
        method: req.method,
        url: req.url,
      }),
      res: (res: { statusCode: number }) => ({ statusCode: res.statusCode }),
    },
  }),
);

app.use(express.json({ limit: '1mb' }));
app.use(cookieParser());

// Gambar produk (di production disajikan langsung oleh Nginx).
app.use(
  '/uploads',
  express.static(UPLOAD_ROOT_DIR, { index: false, dotfiles: 'ignore', maxAge: '30d' }),
);

// Dokumentasi API (Swagger UI). Di bawah /api agar ikut diteruskan Nginx (`location /api/`).
if (apiDocsEnabled) {
  app.use('/api/docs', createApiDocsRouter());
}

app.use(API_PREFIX, apiRouter);

app.use(notFound);
app.use(errorHandler);
