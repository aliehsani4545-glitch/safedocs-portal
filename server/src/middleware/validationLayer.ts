import { Request, Response, NextFunction } from 'express';
import path from 'path';

const ALLOWED_MIME_TYPES = new Set([
  'application/pdf',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.ms-excel',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  'application/vnd.ms-powerpoint',
  'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  'text/plain',
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/tiff',
]);

const MAX_FILE_SIZE_BYTES = 200 * 1024 * 1024;

const SAFE_FILENAME_PATTERN = /^[a-zA-Z0-9._\-\s]{1,200}$/;

export function validateUploadedFile(
  req: Request,
  res: Response,
  next: NextFunction,
): void {
  const files = req.files as Express.Multer.File[] | undefined;
  const singleFile = req.file as Express.Multer.File | undefined;
  const allFiles = files ?? (singleFile ? [singleFile] : []);

  if (allFiles.length === 0) {
    res.status(400).json({
      success: false,
      error: { code: 'NO_FILE_UPLOADED', message: 'Ingen fil uppladdad.' },
    });
    return;
  }

  for (const file of allFiles) {
    if (file.size > MAX_FILE_SIZE_BYTES) {
      res.status(413).json({
        success: false,
        error: {
          code: 'FILE_TOO_LARGE',
          message: 'Filen för stor. Maximal storlek: 200 MB.',
        },
      });
      return;
    }

    if (!ALLOWED_MIME_TYPES.has(file.mimetype)) {
      res.status(415).json({
        success: false,
        error: {
          code: 'UNSUPPORTED_FILE_TYPE',
          message: `Filtyp ej stödd: ${file.mimetype}`,
        },
      });
      return;
    }

    const originalName = file.originalname;
    const basename = path.basename(originalName);
    if (!SAFE_FILENAME_PATTERN.test(basename)) {
      res.status(400).json({
        success: false,
        error: {
          code: 'INVALID_FILENAME',
          message: 'Filnamnet innehåller otillåtna tecken.',
        },
      });
      return;
    }

    const ext = path.extname(originalName).toLowerCase();
    const dangerousExtensions = new Set([
      '.exe', '.bat', '.cmd', '.sh', '.ps1', '.msi', '.dll',
      '.scr', '.vbs', '.jar', '.com', '.pif', '.reg',
    ]);
    if (dangerousExtensions.has(ext)) {
      res.status(400).json({
        success: false,
        error: {
          code: 'DANGEROUS_FILE_EXTENSION',
          message: 'Fil med körbar ändelse ej tillåten.',
        },
      });
      return;
    }
  }

  next();
}

export function sanitizeFilePath(inputPath: string, allowedBase: string): string {
  const resolved = path.resolve(allowedBase, path.basename(inputPath));
  if (!resolved.startsWith(path.resolve(allowedBase))) {
    throw new Error('PATH_TRAVERSAL_DETECTED');
  }
  return resolved;
}
