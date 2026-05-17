import { Request, Response, NextFunction } from 'express';
import { v4 as uuidv4 } from 'uuid';
import { logger } from '../utils/logger';

declare global {
  namespace Express {
    interface Request {
      traceId: string;
      startTime: number;
    }
  }
}

export function requestTracing(req: Request, res: Response, next: NextFunction): void {
  const traceId = uuidv4();
  req.traceId = traceId;
  req.startTime = Date.now();

  res.setHeader('X-Trace-Id', traceId);

  res.on('finish', () => {
    const durationMs = Date.now() - req.startTime;
    logger.info('HTTP_REQUEST', {
      traceId,
      method: req.method,
      statusCode: res.statusCode,
      durationMs,
    });
  });

  next();
}
