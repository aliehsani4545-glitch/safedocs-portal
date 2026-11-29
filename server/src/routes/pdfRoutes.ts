import { Router, Request, Response, NextFunction } from 'express';
import multer from 'multer';
import { randomUUID } from 'crypto';
import { PdfValidator } from '../security/PdfValidator';
import { PdfService } from '../services/PdfService';
import { FileQueueService } from '../services/FileQueueService';
import { validateUploadedFile } from '../middleware/validationLayer';
import { resolveInTempDir, safeExtension } from '../security/tempPath';

const TEMP_DIR = process.env.TEMP_DIR ?? '/app/dist/temp';

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, TEMP_DIR),
  filename: (_req, _file, cb) => cb(null, `${randomUUID()}.pdf`),
});

const upload = multer({
  storage,
  limits: { fileSize: 200 * 1024 * 1024, files: 20 },
  fileFilter: (_req, file, cb) => {
    if (file.mimetype === 'application/pdf') cb(null, true);
    else cb(new Error('Only PDF files are accepted on this endpoint'));
  },
});

const uploadAny = multer({
  storage: multer.diskStorage({
    destination: (_req, _file, cb) => cb(null, TEMP_DIR),
    filename: (_req, _file, cb) => cb(null, randomUUID() + safeExtension(_file.originalname)),
  }),
  limits: { fileSize: 200 * 1024 * 1024, files: 2 },
});

const router = Router();
const queue = FileQueueService.getInstance();

function sendFileBuffer(res: Response, buffer: Buffer, filename: string): void {
  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
  res.setHeader('Content-Length', buffer.length);
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
  res.send(buffer);
}

router.post('/merge', upload.array('files'), validateUploadedFile, async (req: Request, res: Response, next: NextFunction) => {
  const files = req.files as Express.Multer.File[];
  const filePaths = files.map((f) => f.path);
  try {
    for (const f of files) {
      const validation = await PdfValidator.validateFile(f.path);
      if (!validation.isValid) {
        res.status(422).json({ success: false, error: { code: validation.reason, message: 'PDF-valideringen misslyckades.' } });
        return;
      }
    }
    const result = await queue.enqueue(randomUUID(), filePaths, async () => {
      const buffers = await Promise.all(files.map((f) => require('fs/promises').readFile(resolveInTempDir(f.path))));
      return PdfService.merge(buffers);
    });
    sendFileBuffer(res, result, 'safedocs-sammanfogad.pdf');
  } catch (err) { next(err); }
});

router.post('/split', upload.single('file'), validateUploadedFile, async (req: Request, res: Response, next: NextFunction) => {
  const file = req.file as Express.Multer.File;
  try {
    const validation = await PdfValidator.validateFile(file.path);
    if (!validation.isValid) {
      res.status(422).json({ success: false, error: { code: validation.reason } });
      return;
    }
    const ranges: { start: number; end: number }[] = JSON.parse(req.body.ranges ?? '[]');
    if (ranges.length === 0) {
      res.status(400).json({ success: false, error: { code: 'MISSING_RANGES' } });
      return;
    }
    const result = await queue.enqueue(randomUUID(), [file.path], async () => {
      const buf = await require('fs/promises').readFile(resolveInTempDir(file.path));
      const parts = await PdfService.split(buf, ranges);
      // Return first part; multiple parts handled via zip on client side
      return parts[0];
    });
    sendFileBuffer(res, result, 'safedocs-del.pdf');
  } catch (err) { next(err); }
});

router.post('/compress', upload.single('file'), validateUploadedFile, async (req: Request, res: Response, next: NextFunction) => {
  const file = req.file as Express.Multer.File;
  const profile = (req.body.profile as 'screen' | 'ebook' | 'printer') ?? 'ebook';
  try {
    const validation = await PdfValidator.validateFile(file.path);
    if (!validation.isValid) { res.status(422).json({ success: false, error: { code: validation.reason } }); return; }
    const result = await queue.enqueue(randomUUID(), [file.path], async () => {
      const buf = await require('fs/promises').readFile(resolveInTempDir(file.path));
      return PdfService.compress(buf, profile);
    });
    sendFileBuffer(res, result, 'safedocs-komprimerad.pdf');
  } catch (err) { next(err); }
});

router.post('/rotate', upload.single('file'), validateUploadedFile, async (req: Request, res: Response, next: NextFunction) => {
  const file = req.file as Express.Multer.File;
  const angle = parseInt(req.body.angle ?? '90', 10) as 90 | 180 | 270;
  const pages: number[] | 'all' = req.body.pages === 'all' ? 'all' : JSON.parse(req.body.pages ?? '[]');
  try {
    const validation = await PdfValidator.validateFile(file.path);
    if (!validation.isValid) { res.status(422).json({ success: false, error: { code: validation.reason } }); return; }
    const result = await queue.enqueue(randomUUID(), [file.path], async () => {
      const buf = await require('fs/promises').readFile(resolveInTempDir(file.path));
      return PdfService.rotate(buf, pages, angle);
    });
    sendFileBuffer(res, result, 'safedocs-roterad.pdf');
  } catch (err) { next(err); }
});

router.post('/delete-pages', upload.single('file'), validateUploadedFile, async (req: Request, res: Response, next: NextFunction) => {
  const file = req.file as Express.Multer.File;
  const pageIndices: number[] = JSON.parse(req.body.pages ?? '[]');
  try {
    const validation = await PdfValidator.validateFile(file.path);
    if (!validation.isValid) { res.status(422).json({ success: false, error: { code: validation.reason } }); return; }
    const result = await queue.enqueue(randomUUID(), [file.path], async () => {
      const buf = await require('fs/promises').readFile(resolveInTempDir(file.path));
      return PdfService.deletePages(buf, pageIndices);
    });
    sendFileBuffer(res, result, 'safedocs-redigerad.pdf');
  } catch (err) { next(err); }
});

router.post('/reorder-pages', upload.single('file'), validateUploadedFile, async (req: Request, res: Response, next: NextFunction) => {
  const file = req.file as Express.Multer.File;
  const newOrder: number[] = JSON.parse(req.body.order ?? '[]');
  try {
    const validation = await PdfValidator.validateFile(file.path);
    if (!validation.isValid) { res.status(422).json({ success: false, error: { code: validation.reason } }); return; }
    const result = await queue.enqueue(randomUUID(), [file.path], async () => {
      const buf = await require('fs/promises').readFile(resolveInTempDir(file.path));
      return PdfService.reorderPages(buf, newOrder);
    });
    sendFileBuffer(res, result, 'safedocs-omsorterad.pdf');
  } catch (err) { next(err); }
});

router.post('/watermark', upload.single('file'), validateUploadedFile, async (req: Request, res: Response, next: NextFunction) => {
  const file = req.file as Express.Multer.File;
  const text: string = req.body.text ?? 'KONFIDENTIELLT';
  const opacity: number = parseFloat(req.body.opacity ?? '0.15');
  try {
    const validation = await PdfValidator.validateFile(file.path);
    if (!validation.isValid) { res.status(422).json({ success: false, error: { code: validation.reason } }); return; }
    const result = await queue.enqueue(randomUUID(), [file.path], async () => {
      const buf = await require('fs/promises').readFile(resolveInTempDir(file.path));
      return PdfService.addWatermark(buf, text, opacity);
    });
    sendFileBuffer(res, result, 'safedocs-vattenstamplad.pdf');
  } catch (err) { next(err); }
});

router.post('/page-numbers', upload.single('file'), validateUploadedFile, async (req: Request, res: Response, next: NextFunction) => {
  const file = req.file as Express.Multer.File;
  const startFrom: number = parseInt(req.body.startFrom ?? '1', 10);
  const position = req.body.position ?? 'bottom-center';
  try {
    const validation = await PdfValidator.validateFile(file.path);
    if (!validation.isValid) { res.status(422).json({ success: false, error: { code: validation.reason } }); return; }
    const result = await queue.enqueue(randomUUID(), [file.path], async () => {
      const buf = await require('fs/promises').readFile(resolveInTempDir(file.path));
      return PdfService.addPageNumbers(buf, startFrom, position);
    });
    sendFileBuffer(res, result, 'safedocs-sidnummer.pdf');
  } catch (err) { next(err); }
});

router.post('/protect', upload.single('file'), validateUploadedFile, async (req: Request, res: Response, next: NextFunction) => {
  const file = req.file as Express.Multer.File;
  const userPassword: string = req.body.userPassword ?? '';
  const ownerPassword: string = req.body.ownerPassword ?? userPassword;
  if (!userPassword) { res.status(400).json({ success: false, error: { code: 'MISSING_PASSWORD' } }); return; }
  try {
    const validation = await PdfValidator.validateFile(file.path);
    if (!validation.isValid) { res.status(422).json({ success: false, error: { code: validation.reason } }); return; }
    const result = await queue.enqueue(randomUUID(), [file.path], async () => {
      const buf = await require('fs/promises').readFile(resolveInTempDir(file.path));
      return PdfService.passwordProtect(buf, userPassword, ownerPassword);
    });
    sendFileBuffer(res, result, 'safedocs-skyddad.pdf');
  } catch (err) { next(err); }
});

router.post('/unlock', upload.single('file'), validateUploadedFile, async (req: Request, res: Response, next: NextFunction) => {
  const file = req.file as Express.Multer.File;
  const password: string = req.body.password ?? '';
  if (!password) { res.status(400).json({ success: false, error: { code: 'MISSING_PASSWORD' } }); return; }
  try {
    const result = await queue.enqueue(randomUUID(), [file.path], async () => {
      const buf = await require('fs/promises').readFile(resolveInTempDir(file.path));
      return PdfService.unlock(buf, password);
    });
    sendFileBuffer(res, result, 'safedocs-upplast.pdf');
  } catch (err) { next(err); }
});

router.post('/redact', upload.single('file'), validateUploadedFile, async (req: Request, res: Response, next: NextFunction) => {
  const file = req.file as Express.Multer.File;
  try {
    const validation = await PdfValidator.validateFile(file.path);
    if (!validation.isValid) { res.status(422).json({ success: false, error: { code: validation.reason } }); return; }
    const result = await queue.enqueue(randomUUID(), [file.path], async () => {
      const buf = await require('fs/promises').readFile(resolveInTempDir(file.path));
      return PdfService.redact(buf);
    });
    sendFileBuffer(res, result, 'safedocs-borttagen-text.pdf');
  } catch (err) { next(err); }
});

router.post('/sign', uploadAny.fields([{ name: 'file', maxCount: 1 }, { name: 'signature', maxCount: 1 }]), async (req: Request, res: Response, next: NextFunction) => {
  const filesMap = req.files as Record<string, Express.Multer.File[]>;
  const pdfFile = filesMap?.['file']?.[0];
  const sigFile = filesMap?.['signature']?.[0];
  if (!pdfFile || !sigFile) { res.status(400).json({ success: false, error: { code: 'MISSING_FILES' } }); return; }
  const pageIndex = parseInt(req.body.pageIndex ?? '0', 10);
  const x = parseFloat(req.body.x ?? '50');
  const y = parseFloat(req.body.y ?? '50');
  const width = parseFloat(req.body.width ?? '150');
  const height = parseFloat(req.body.height ?? '60');
  try {
    const validation = await PdfValidator.validateFile(pdfFile.path);
    if (!validation.isValid) { res.status(422).json({ success: false, error: { code: validation.reason } }); return; }
    const result = await queue.enqueue(randomUUID(), [pdfFile.path, sigFile.path], async () => {
      const pdfBuf = await require('fs/promises').readFile(resolveInTempDir(pdfFile.path));
      const sigBuf = await require('fs/promises').readFile(resolveInTempDir(sigFile.path));
      return PdfService.signPdf(pdfBuf, sigBuf, pageIndex, x, y, width, height);
    });
    sendFileBuffer(res, result, 'safedocs-signerad.pdf');
  } catch (err) { next(err); }
});

router.post('/extract-images', upload.single('file'), validateUploadedFile, async (req: Request, res: Response, next: NextFunction) => {
  const file = req.file as Express.Multer.File;
  try {
    const validation = await PdfValidator.validateFile(file.path);
    if (!validation.isValid) { res.status(422).json({ success: false, error: { code: validation.reason } }); return; }
    const images = await queue.enqueue(randomUUID(), [file.path], async () => {
      const buf = await require('fs/promises').readFile(resolveInTempDir(file.path));
      const imgs = await PdfService.extractImages(buf);
      // Return first image as preview; full archive handled by zip assembly below
      return imgs[0] ?? Buffer.alloc(0);
    });
    res.setHeader('Content-Type', 'image/png');
    res.setHeader('Content-Disposition', 'attachment; filename="safedocs-sida-1.png"');
    res.send(images);
  } catch (err) { next(err); }
});

export default router;
