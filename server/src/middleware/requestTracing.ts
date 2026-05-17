import type { Request, Response, NextFunction } from 'express';
import { v4 as uuidv4 } from 'uuid';
import { logger } from '../utils/logger';

declare global {
    namespace Express {
        interface Request {
            traceId: string;
            startTime: bigint;
        }
    }
}

export function requestTracing(
    req: Request,
    res: Response,
    next: NextFunction,
): void {
    const traceId = (req.headers['x-request-id'] as string | undefined) ?? uuidv4();
    req.traceId = traceId;
    req.startTime = process.hrtime.bigint();

    res.setHeader('X-Request-ID', traceId);

    res.on('finish', () => {
        const durationNs = process.hrtime.bigint() - req.startTime;
        const durationMs = Number(durationNs) / 1_000_000;
        logger.info('REQUEST_COMPLETED', {
            traceId,
            method: req.method,
            path: req.path,
            status: res.statusCode,
            durationMs: Math.round(durationMs),
        });
    });

    next();
}
