import { Request, Response, NextFunction } from 'express';
import { logger } from '../utils/logger';

export interface ApiError extends Error {
  statusCode?: number;
  code?: string;
}

export function errorHandler(
  err: ApiError,
  req: Request,
  res: Response,
  _next: NextFunction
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
    traceId,
    code: err.code ?? 'INTERNAL_ERROR',
    message:
      statusCode === 500
        ? 'Ett internt serverfel har inträffat. Vänligen försök igen.'
        : err.message,
  });
}

export function createApiError(message: string, statusCode: number, code: string): ApiError {
  const error = new Error(message) as ApiError;
  error.statusCode = statusCode;
  error.code = code;
  return error;
}
