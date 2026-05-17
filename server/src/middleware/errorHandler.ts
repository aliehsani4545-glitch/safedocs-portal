import { Request, Response, NextFunction } from 'express';
import { logger } from '../utils/logger';

export interface AppError extends Error {
  statusCode?: number;
  code?: string;
}

export function errorHandler(
  err: AppError,
  req: Request,
  res: Response,
  _next: NextFunction,
): void {
  const statusCode = err.statusCode ?? 500;
  const traceId = req.traceId ?? 'unknown';

  logger.error('UNHANDLED_ERROR', {
    traceId,
    statusCode,
    code: err.code ?? 'INTERNAL_ERROR',
    message: err.message,
  });

  res.status(statusCode).json({
    success: false,
    error: {
      code: err.code ?? 'INTERNAL_SERVER_ERROR',
      message:
        statusCode < 500
          ? err.message
          : 'Ett internt serverfel har inträffat. Kontakta systemadministratören.',
      traceId,
    },
  });
}
