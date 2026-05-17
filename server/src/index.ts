import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import compression from 'compression';
import { applySecurityHeaders } from './security/securityHeaders';
import { requestTracing } from './middleware/requestTracing';
import { errorHandler } from './middleware/errorHandler';
import pdfRoutes from './routes/pdfRoutes';
import convertRoutes from './routes/convertRoutes';
import adminRoutes from './routes/adminRoutes';
import { startCleanupWorker, stopCleanupWorker, ensureTempDir } from './services/CleanupWorker';
import { logger } from './utils/logger';

const PORT = parseInt(process.env.PORT ?? '3001', 10);
const app = express();

app.disable('x-powered-by');
app.set('trust proxy', 1);

app.use(requestTracing);
app.use(applySecurityHeaders);
app.use(compression());
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: false, limit: '1mb' }));

const allowedOrigin = process.env.CLIENT_ORIGIN ?? 'http://localhost:5173';
app.use(
  cors({
    origin: allowedOrigin,
    methods: ['GET', 'POST'],
    allowedHeaders: ['Content-Type', 'X-Trace-Id'],
    exposedHeaders: ['X-Trace-Id', 'Content-Disposition'],
    credentials: false,
  }),
);

app.use('/api/v1/pdf', pdfRoutes);
app.use('/api/v1/convert', convertRoutes);
app.use('/api/v1/admin', adminRoutes);

app.get('/api/v1/health', (_req, res) => {
  res.status(200).json({ status: 'ok', ts: new Date().toISOString() });
});

app.use((_req, res) => {
  res.status(404).json({ success: false, error: { code: 'NOT_FOUND', message: 'Resursen hittades inte.' } });
});

app.use(errorHandler);

async function bootstrap(): Promise<void> {
  await ensureTempDir();
  startCleanupWorker();

  const server = app.listen(PORT, '0.0.0.0', () => {
    logger.info('SERVER_STARTED', { port: PORT, env: process.env.NODE_ENV ?? 'development' });
  });

  const gracefulShutdown = (signal: string) => {
    logger.info(`SHUTDOWN_SIGNAL: ${signal}`);
    stopCleanupWorker();
    server.close(() => {
      logger.info('SERVER_CLOSED');
      process.exit(0);
    });
    setTimeout(() => process.exit(1), 10000).unref();
  };

  process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
  process.on('SIGINT', () => gracefulShutdown('SIGINT'));
  process.on('uncaughtException', (err) => {
    logger.error('UNCAUGHT_EXCEPTION', { message: err.message });
    process.exit(1);
  });
  process.on('unhandledRejection', (reason) => {
    logger.error('UNHANDLED_REJECTION', { reason: String(reason) });
  });
}

bootstrap().catch((err) => {
  console.error('Bootstrap failed:', err);
  process.exit(1);
});
