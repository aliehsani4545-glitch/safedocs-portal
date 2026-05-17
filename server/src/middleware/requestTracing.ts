import { Request, Response, NextFunction } from 'express';
import { randomUUID } from 'crypto';
import { logger } from '../utils/logger';

declare global {
  namespace Express {
    interface Request {
      traceId: string;
      startTime: number;
    }
  }
}

export function requestTracing(
  req: Request,
  res: Response,
  next: NextFunction,
): void {
  req.traceId = randomUUID();
  req.startTime = Date.now();

  res.setHeader('X-Trace-Id', req.traceId);

  res.on('finish', () => {
    const duration = Date.now() - req.startTime;
    logger.info('HTTP_REQUEST', {
      traceId: req.traceId,
      method: req.method,
      path: req.path,
      statusCode: res.statusCode,
      durationMs: duration,
    });
  });

  next();
}
