import { env } from './config/env';
import { app } from './app';
import {
  startExpirePendingOrdersJob,
  stopExpirePendingOrdersJob,
} from './jobs/expire-pending-orders.job';
import { logger } from './lib/logger';
import { prisma } from './lib/prisma';
import { ensureUploadDirs } from './middlewares/upload';

ensureUploadDirs();

const server = app.listen(env.PORT, (error?: Error) => {
  if (error) {
    logger.fatal({ err: error }, 'Gagal menjalankan server');
    process.exit(1);
  }
  logger.info(
    { port: env.PORT, env: env.NODE_ENV, midtransProduction: env.MIDTRANS_IS_PRODUCTION },
    `API berjalan di http://localhost:${env.PORT}/api/v1`,
  );
  startExpirePendingOrdersJob();
});

let shuttingDown = false;

async function shutdown(signal: string): Promise<void> {
  if (shuttingDown) return;
  shuttingDown = true;
  logger.info({ signal }, 'Menghentikan server...');

  stopExpirePendingOrdersJob();
  server.close(async () => {
    await prisma.$disconnect();
    logger.info('Server berhenti');
    process.exit(0);
  });

  // Paksa berhenti jika koneksi tidak kunjung selesai.
  setTimeout(() => process.exit(1), 10_000).unref();
}

process.on('SIGINT', () => void shutdown('SIGINT'));
process.on('SIGTERM', () => void shutdown('SIGTERM'));

process.on('unhandledRejection', (reason) => {
  logger.error({ err: reason }, 'Unhandled promise rejection');
});
