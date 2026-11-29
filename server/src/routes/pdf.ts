import { Router, Request, Response } from 'express';
import multer from 'multer';
import { PDFService } from '../services/pdf.service';

const router = Router();
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 50 * 1024 * 1024 } });

// ─── MERGE PDF ────────────────────────────────────────────────────────────────
router.post('/merge', upload.array('files', 20), async (req: Request, res: Response) => {
  try {
    const files = req.files as Express.Multer.File[];
    if (!Array.isArray(files) || files.length < 2) {
      res.status(400).json({ error: 'At least 2 PDF files required' });
      return;
    }
    const merged = await PDFService.mergePDFs(files.map(f => f.buffer));
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', 'attachment; filename="merged.pdf"');
    res.send(Buffer.from(merged));
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// ─── EDIT PDF (add text overlay) ──────────────────────────────────────────────
router.post('/edit', upload.single('file'), async (req: Request, res: Response) => {
  try {
    const file = req.file;
    if (!file) {
      res.status(400).json({ error: 'No file uploaded' });
      return;
    }
    const { text, page: pageNum, x, y, fontSize, color } = req.body;
    const edited = await PDFService.editPDF(file.buffer, {
      text: text || '',
      page: parseInt(pageNum) || 0,
      x: parseFloat(x) || 50,
      y: parseFloat(y) || 50,
      fontSize: parseFloat(fontSize) || 12,
      color: color || '#000000',
    });
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', 'attachment; filename="edited.pdf"');
    res.send(Buffer.from(edited));
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// ─── WORD → PDF ───────────────────────────────────────────────────────────────
router.post('/word-to-pdf', upload.single('file'), async (req: Request, res: Response) => {
  try {
    const file = req.file;
    if (!file) {
      res.status(400).json({ error: 'No file uploaded' });
      return;
    }
    const result = await PDFService.wordToPDF(file.buffer, file.originalname);
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', 'attachment; filename="converted.pdf"');
    res.send(result);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// ─── PDF → WORD ───────────────────────────────────────────────────────────────
router.post('/pdf-to-word', upload.single('file'), async (req: Request, res: Response) => {
  try {
    const file = req.file;
    if (!file) {
      res.status(400).json({ error: 'No file uploaded' });
      return;
    }
    const result = await PDFService.pdfToWord(file.buffer);
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document');
    res.setHeader('Content-Disposition', 'attachment; filename="converted.docx"');
    res.send(result);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// ─── IMAGE → PDF ──────────────────────────────────────────────────────────────
router.post('/image-to-pdf', upload.array('files', 20), async (req: Request, res: Response) => {
  try {
    const files = req.files as Express.Multer.File[];
    if (!files || files.length === 0) {
      res.status(400).json({ error: 'No files uploaded' });
      return;
    }
    const result = await PDFService.imagesToPDF(files.map(f => ({ buffer: f.buffer, mimetype: f.mimetype })));
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', 'attachment; filename="images.pdf"');
    res.send(Buffer.from(result));
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

export default router;
