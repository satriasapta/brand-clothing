import fs from 'node:fs';
import path from 'node:path';
import { Router, type RequestHandler } from 'express';
import helmet from 'helmet';
import swaggerUi from 'swagger-ui-express';
import { parse } from 'yaml';
import { HttpError } from './http-error';
import { logger } from './logger';

// Dokumentasi API: Swagger UI di /api/docs, spesifikasi mentah di /api/docs/openapi.{json,yaml}.
// Sumber kebenaran spesifikasi: backend/docs/openapi.yaml (src/lib & dist/lib → ../../docs).
export const OPENAPI_FILE = path.resolve(__dirname, '../../docs/openapi.yaml');

const swaggerOptions: swaggerUi.SwaggerUiOptions = {
  customSiteTitle: 'Toko Baju API Docs',
  customCss: '.swagger-ui .topbar { display: none }',
  // Spesifikasi dimuat lewat URL (bukan disisipkan ke JS): swagger-ui-express memakai
  // String.replace sehingga teks seperti "$`" di spesifikasi bisa merusak skrip. URL eksplisit
  // juga membuat parameter ?url= di address bar diabaikan.
  swaggerUrl: './openapi.json',
  swaggerOptions: {
    docExpansion: 'none',
    filter: true,
    displayRequestDuration: true,
    defaultModelsExpandDepth: 0,
    // Cookie admin_token ikut terkirim pada "Try it out" (same-origin).
    withCredentials: true,
    // Tanpa badge validator online (request ke pihak ketiga).
    validatorUrl: null,
  },
};

/** Tambahkan "/" di akhir agar aset relatif Swagger UI (./swagger-ui.css) termuat benar. */
const ensureTrailingSlash: RequestHandler = (req, res, next) => {
  const pathname = req.originalUrl.split('?')[0];
  if (req.path === '/' && !pathname.endsWith('/')) {
    res.redirect(301, `${pathname}/`);
    return;
  }
  next();
};

function loadSpec(): unknown | null {
  try {
    return parse(fs.readFileSync(OPENAPI_FILE, 'utf8'));
  } catch (err) {
    // Dokumentasi rusak tidak boleh menjatuhkan API.
    logger.error({ err, file: OPENAPI_FILE }, 'Gagal memuat openapi.yaml, dokumentasi API dinonaktifkan');
    return null;
  }
}

export function createApiDocsRouter(): Router {
  const router = Router();
  const spec = loadSpec();

  if (spec === null) {
    router.use((_req, _res, next) => {
      next(new HttpError(500, 'INTERNAL_ERROR', 'Dokumentasi API tidak tersedia'));
    });
    return router;
  }

  // CSP global helmet + upgrade-insecure-requests memblokir aset Swagger UI saat diakses lewat http (lokal).
  router.use(
    helmet.contentSecurityPolicy({
      useDefaults: true,
      directives: { 'upgrade-insecure-requests': null },
    }),
  );

  router.get('/openapi.json', (_req, res) => {
    res.json(spec);
  });
  router.get('/openapi.yaml', (_req, res) => {
    res.type('application/yaml').sendFile(OPENAPI_FILE);
  });

  router.use(ensureTrailingSlash);
  router.use('/', swaggerUi.serveFiles(undefined, swaggerOptions), swaggerUi.setup(undefined, swaggerOptions));

  return router;
}
