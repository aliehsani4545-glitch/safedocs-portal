import type { Request, Response, NextFunction } from 'express';
import * as path from 'path';
import type { ApiError } from './errorHandler';

const ALLOWED_MIME_TYPES = new Set([
    'application/pdf',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'application/vnd.ms-excel',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    'application/vnd.ms-powerpoint',
    'application/vnd.openxmlformats-officedocument.presentationml.presentation',
    'image/jpeg',
    'image/png',
    'text/plain',
]);

const ALLOWED_EXTENSIONS = new Set([
    '.pdf', '.doc', '.docx', '.xls', '.xlsx',
    '.ppt', '.pptx', '.jpg', '.jpeg', '.png', '.txt',
]);

const MAX_FILE_SIZE = parseInt(process.env['MAX_FILE_SIZE_BYTES'] ?? '52428800', 10);
const MAX_BATCH_SIZE = parseInt(process.env['MAX_FILES_PER_BATCH'] ?? '20', 10);

/**
 * Guards against path traversal by ensuring the resolved file path
 * stays within the expected tmpfs directory.
 */
export function assertSafePath(filePath: string, allowedBase: string): void {
    const resolved = path.resolve(filePath);
    const base = path.resolve(allowedBase);
    if (!resolved.startsWith(base + path.sep) && resolved !== base) {
        const err: ApiError = new Error('PATH_TRAVERSAL_ATTEMPT_BLOCKED');
        err.statusCode = 400;
        err.code = 'PATH_TRAVERSAL_BLOCKED';
        throw err;
    }
}

export function validateUploadedFiles(
    req: Request,
    res: Response,
    next: NextFunction,
): void {
    const files = req.files as Express.Multer.File[] | undefined;
    if (files === undefined || files.length === 0) {
        const err: ApiError = new Error('Inga filer skickades med förfrågan.');
        err.statusCode = 400;
        err.code = 'NO_FILES_UPLOADED';
        return next(err);
    }

    if (files.length > MAX_BATCH_SIZE) {
        const err: ApiError = new Error(`Max ${MAX_BATCH_SIZE} filer per batch tillåts.`);
        err.statusCode = 400;
        err.code = 'BATCH_SIZE_EXCEEDED';
        return next(err);
    }

    for (const file of files) {
        if (file.size > MAX_FILE_SIZE) {
            const err: ApiError = new Error(`Filen överskrider maxgränsen på ${MAX_FILE_SIZE / 1_048_576} MB.`);
            err.statusCode = 413;
            err.code = 'FILE_TOO_LARGE';
            return next(err);
        }

        if (!ALLOWED_MIME_TYPES.has(file.mimetype)) {
            const err: ApiError = new Error('MIME-typ ej tillåten.');
            err.statusCode = 415;
            err.code = 'MIME_TYPE_NOT_ALLOWED';
            return next(err);
        }

        const ext = path.extname(file.originalname).toLowerCase();
        if (!ALLOWED_EXTENSIONS.has(ext)) {
            const err: ApiError = new Error('Filändelse ej tillåten.');
            err.statusCode = 415;
            err.code = 'EXTENSION_NOT_ALLOWED';
            return next(err);
        }
    }

    next();
}
