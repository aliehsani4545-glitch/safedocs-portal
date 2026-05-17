import { Request, Response, NextFunction } from 'express';
import { z, ZodSchema } from 'zod';
import path from 'path';
import { createApiError } from './errorHandler';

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

/** Validates that an uploaded file has a permitted MIME type and extension. */
export function validateUploadedFile(req: Request, _res: Response, next: NextFunction): void {
  if (!req.file) {
    return next(createApiError('Ingen fil uppladdad.', 400, 'NO_FILE_PROVIDED'));
  }

  if (!ALLOWED_MIME_TYPES.has(req.file.mimetype)) {
    return next(
      createApiError(
        `Filtypen ${req.file.mimetype} stöds inte.`,
        415,
        'UNSUPPORTED_MEDIA_TYPE'
      )
    );
  }

  const ext = path.extname(req.file.originalname).toLowerCase();
  if (!ALLOWED_EXTENSIONS.has(ext)) {
    return next(
      createApiError(
        `Filändelsen ${ext} tillåts inte.`,
        415,
        'UNSUPPORTED_FILE_EXTENSION'
      )
    );
  }

  next();
}

/** Validates that multiple uploaded files all meet MIME and extension requirements. */
export function validateUploadedFiles(req: Request, _res: Response, next: NextFunction): void {
  const files = req.files as Express.Multer.File[] | undefined;

  if (!files || files.length === 0) {
    return next(createApiError('Inga filer uppladdade.', 400, 'NO_FILES_PROVIDED'));
  }

  for (const file of files) {
    if (!ALLOWED_MIME_TYPES.has(file.mimetype)) {
      return next(
        createApiError(
          `Filtypen ${file.mimetype} stöds inte.`,
          415,
          'UNSUPPORTED_MEDIA_TYPE'
        )
      );
    }
    const ext = path.extname(file.originalname).toLowerCase();
    if (!ALLOWED_EXTENSIONS.has(ext)) {
      return next(
        createApiError(
          `Filändelsen ${ext} tillåts inte.`,
          415,
          'UNSUPPORTED_FILE_EXTENSION'
        )
      );
    }
  }

  next();
}

/** Generic Zod body schema validator middleware factory. */
export function validateBody<T>(schema: ZodSchema<T>) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    const result = schema.safeParse(req.body);
    if (!result.success) {
      const firstError = result.error.errors[0];
      return next(
        createApiError(
          firstError?.message ?? 'Ogiltig förfrågan.',
          400,
          'VALIDATION_ERROR'
        )
      );
    }
    req.body = result.data;
    next();
  };
}

export { z };
