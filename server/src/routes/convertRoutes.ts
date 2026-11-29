import { Router, Request, Response, NextFunction } from 'express';
import multer from 'multer';
import { randomUUID } from 'crypto';
import { ConversionService } from '../services/ConversionService';
import { FileQueueService } from '../services/FileQueueService';
import { validateUploadedFile } from '../middleware/validationLayer';
import { resolveInTempDir, safeExtension } from '../security/tempPath';

const TEMP_DIR = process.env.TEMP_DIR ?? '/app/dist/temp';

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, TEMP_DIR),
  filename: (_req, _file, cb) => cb(null, randomUUID() + safeExtension(_file.originalname)),
});

const upload = multer({ storage, limits: { fileSize: 200 * 1024 * 1024 } });
const router = Router();
const queue = FileQueueService.getInstance();

const OFFICE_MIMES = new Set([
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.ms-excel',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  'application/vnd.ms-powerpoint',
  'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  'text/plain',
]);

const IMAGE_MIMES = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/tiff']);

router.post('/office-to-pdf', upload.single('file'), validateUploadedFile, async (req: Request, res: Response, next: NextFunction) => {
  const file = req.file as Express.Multer.File;
  if (!OFFICE_MIMES.has(file.mimetype)) {
    res.status(415).json({ success: false, error: { code: 'UNSUPPORTED_MIME', message: 'Stöds ej för konvertering.' } });
    return;
  }
  try {
    const result = await queue.enqueue(randomUUID(), [file.path], async () => {
      const buf = await require('fs/promises').readFile(resolveInTempDir(file.path));
      return ConversionService.officeToPdf(buf, file.mimetype);
    });
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', 'attachment; filename="safedocs-konverterad.pdf"');
    res.setHeader('Cache-Control', 'no-store');
    res.send(result);
  } catch (err) { next(err); }
});

router.post('/image-to-pdf', upload.single('file'), validateUploadedFile, async (req: Request, res: Response, next: NextFunction) => {
  const file = req.file as Express.Multer.File;
  if (!IMAGE_MIMES.has(file.mimetype)) {
    res.status(415).json({ success: false, error: { code: 'UNSUPPORTED_MIME' } });
    return;
  }
  try {
    const result = await queue.enqueue(randomUUID(), [file.path], async () => {
      const buf = await require('fs/promises').readFile(resolveInTempDir(file.path));
      return ConversionService.imageToPdf(buf, file.mimetype);
    });
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', 'attachment; filename="safedocs-bild-till-pdf.pdf"');
    res.setHeader('Cache-Control', 'no-store');
    res.send(result);
  } catch (err) { next(err); }
});

router.post('/pdf-to-images', upload.single('file'), validateUploadedFile, async (req: Request, res: Response, next: NextFunction) => {
  const file = req.file as Express.Multer.File;
  const format = (req.body.format as 'png' | 'jpg') ?? 'png';
  const dpi = parseInt(req.body.dpi ?? '150', 10);
  try {
    const result = await queue.enqueue(randomUUID(), [file.path], async () => {
      const buf = await require('fs/promises').readFile(resolveInTempDir(file.path));
      const images = await ConversionService.pdfToImages(buf, format, dpi);
      return images[0] ?? Buffer.alloc(0);
    });
    const mime = format === 'jpg' ? 'image/jpeg' : 'image/png';
    res.setHeader('Content-Type', mime);
    res.setHeader('Content-Disposition', `attachment; filename="safedocs-sida-1.${format}"`);
    res.setHeader('Cache-Control', 'no-store');
    res.send(result);
  } catch (err) { next(err); }
});

export default router;
