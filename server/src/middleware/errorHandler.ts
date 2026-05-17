import type { Request, Response, NextFunction } from 'express';
import { logger } from '../utils/logger';

export interface ApiError extends Error {
    statusCode?: number;
    code?: string;
}

export function errorHandler(
    err: ApiError,
    req: Request,
    res: Response,
    _next: NextFunction,
): void {
    const statusCode = err.statusCode ?? 500;
    const traceId = req.traceId ?? 'unknown';

    logger.error('UNHANDLED_API_ERROR', {
        traceId,
        statusCode,
        code: err.code ?? 'INTERNAL_ERROR',
        message: err.message,
    });

    res.status(statusCode).json({
        success: false,
        error: {
            code: err.code ?? 'INTERNAL_ERROR',
            message: statusCode >= 500
                ? 'Ett internt serverfel inträffade. Kontakta systemadministratören.'
                : err.message,
        },
        traceId,
    });
}
