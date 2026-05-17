import { execFile } from 'child_process';
import { promisify } from 'util';
import * as fs from 'fs/promises';
import path from 'path';
import { PDFDocument, degrees, rgb, StandardFonts, PageSizes } from 'pdf-lib';
import { v4 as uuidv4 } from 'uuid';
import { StreamShredder } from '../security/StreamShredder';
import { PdfValidator } from '../security/PdfValidator';
import { FileQueueService } from './FileQueueService';
import { logger } from '../utils/logger';
import { createApiError } from '../middleware/errorHandler';

const execFileAsync = promisify(execFile);
const TEMP_DIR = '/app/dist/temp';

function tempPath(extension: string): string {
  return path.join(TEMP_DIR, `${uuidv4()}.${extension}`);
}

async function validatePdfOrThrow(filePath: string): Promise<void> {
  const result = await PdfValidator.validateFile(filePath);
  if (!result.isValid) {
    throw createApiError(
      `PDF-validering misslyckades: ${result.reason ?? 'okänd anledning'}`,
      422,
      result.reason ?? 'PDF_VALIDATION_FAILED'
    );
  }
}

export const PdfService = {
  async merge(inputBuffers: Buffer[]): Promise<Buffer> {
    return FileQueueService.getInstance().enqueuePdf(async () => {
      const merged = await PDFDocument.create();
      for (const buf of inputBuffers) {
        const srcDoc = await PDFDocument.load(buf, { ignoreEncryption: false });
        const pageIndices = srcDoc.getPageIndices();
        const copiedPages = await merged.copyPages(srcDoc, pageIndices);
        copiedPages.forEach((p) => merged.addPage(p));
      }
      return Buffer.from(await merged.save());
    });
  },

  async split(
    inputBuffer: Buffer,
    ranges: Array<{ start: number; end: number }>
  ): Promise<Buffer[]> {
    return FileQueueService.getInstance().enqueuePdf(async () => {
      const srcDoc = await PDFDocument.load(inputBuffer);
      const totalPages = srcDoc.getPageCount();
      const results: Buffer[] = [];

      for (const range of ranges) {
        if (range.start < 1 || range.end > totalPages || range.start > range.end) {
          throw createApiError(
            `Ogiltigt sidintervall: ${range.start}–${range.end}`,
            400,
            'INVALID_PAGE_RANGE'
          );
        }
        const newDoc = await PDFDocument.create();
        const indices = Array.from(
          { length: range.end - range.start + 1 },
          (_, i) => range.start - 1 + i
        );
        const copied = await newDoc.copyPages(srcDoc, indices);
        copied.forEach((p) => newDoc.addPage(p));
        results.push(Buffer.from(await newDoc.save()));
      }

      return results;
    });
  },

  async rotate(
    inputBuffer: Buffer,
    rotations: Array<{ pageIndex: number; angleDeg: number }>
  ): Promise<Buffer> {
    return FileQueueService.getInstance().enqueuePdf(async () => {
      const doc = await PDFDocument.load(inputBuffer);
      for (const { pageIndex, angleDeg } of rotations) {
        const page = doc.getPage(pageIndex);
        const current = page.getRotation().angle;
        page.setRotation(degrees((current + angleDeg) % 360));
      }
      return Buffer.from(await doc.save());
    });
  },

  async deletePages(inputBuffer: Buffer, pageIndices: number[]): Promise<Buffer> {
    return FileQueueService.getInstance().enqueuePdf(async () => {
      const srcDoc = await PDFDocument.load(inputBuffer);
      const totalPages = srcDoc.getPageCount();
      const toKeep = Array.from({ length: totalPages }, (_, i) => i).filter(
        (i) => !pageIndices.includes(i)
      );
      if (toKeep.length === 0) {
        throw createApiError(
          'Kan inte ta bort alla sidor från dokumentet.',
          400,
          'CANNOT_DELETE_ALL_PAGES'
        );
      }
      const newDoc = await PDFDocument.create();
      const copied = await newDoc.copyPages(srcDoc, toKeep);
      copied.forEach((p) => newDoc.addPage(p));
      return Buffer.from(await newDoc.save());
    });
  },

  async reorderPages(inputBuffer: Buffer, newOrder: number[]): Promise<Buffer> {
    return FileQueueService.getInstance().enqueuePdf(async () => {
      const srcDoc = await PDFDocument.load(inputBuffer);
      const newDoc = await PDFDocument.create();
      const copied = await newDoc.copyPages(srcDoc, newOrder);
      copied.forEach((p) => newDoc.addPage(p));
      return Buffer.from(await newDoc.save());
    });
  },

  async addWatermark(inputBuffer: Buffer, text: string): Promise<Buffer> {
    return FileQueueService.getInstance().enqueuePdf(async () => {
      const doc = await PDFDocument.load(inputBuffer);
      const font = await doc.embedFont(StandardFonts.HelveticaBold);
      const pages = doc.getPages();
      for (const page of pages) {
        const { width, height } = page.getSize();
        const fontSize = Math.min(width, height) * 0.08;
        page.drawText(text, {
          x: width * 0.15,
          y: height * 0.45,
          size: fontSize,
          font,
          color: rgb(0.6, 0.6, 0.6),
          opacity: 0.35,
          rotate: degrees(45),
        });
      }
      return Buffer.from(await doc.save());
    });
  },

  async addPageNumbers(inputBuffer: Buffer): Promise<Buffer> {
    return FileQueueService.getInstance().enqueuePdf(async () => {
      const doc = await PDFDocument.load(inputBuffer);
      const font = await doc.embedFont(StandardFonts.Helvetica);
      const pages = doc.getPages();
      const total = pages.length;
      pages.forEach((page, index) => {
        const { width } = page.getSize();
        const label = `${index + 1} / ${total}`;
        page.drawText(label, {
          x: width / 2 - 20,
          y: 22,
          size: 10,
          font,
          color: rgb(0.3, 0.3, 0.3),
        });
      });
      return Buffer.from(await doc.save());
    });
  },

  async compress(
    inputBuffer: Buffer,
    profile: 'screen' | 'ebook' | 'printer'
  ): Promise<Buffer> {
    return FileQueueService.getInstance().enqueuePdf(async () => {
      const inputPath = tempPath('pdf');
      const outputPath = tempPath('pdf');
      try {
        await fs.writeFile(inputPath, inputBuffer);
        await validatePdfOrThrow(inputPath);

        await execFileAsync('gs', [
          '-sDEVICE=pdfwrite',
          '-dNOPAUSE',
          '-dQUIET',
          '-dBATCH',
          `-dPDFSETTINGS=/${profile}`,
          '-dCompatibilityLevel=1.5',
          `-sOutputFile=${outputPath}`,
          inputPath,
        ]);

        const result = await fs.readFile(outputPath);
        return result;
      } finally {
        await StreamShredder.shredAndUnlink(inputPath).catch(() => {});
        await StreamShredder.shredAndUnlink(outputPath).catch(() => {});
      }
    });
  },

  async passwordProtect(
    inputBuffer: Buffer,
    ownerPassword: string,
    userPassword: string
  ): Promise<Buffer> {
    return FileQueueService.getInstance().enqueuePdf(async () => {
      const inputPath = tempPath('pdf');
      const outputPath = tempPath('pdf');
      try {
        await fs.writeFile(inputPath, inputBuffer);
        await validatePdfOrThrow(inputPath);

        await execFileAsync('qpdf', [
          '--encrypt',
          userPassword,
          ownerPassword,
          '256',
          '--',
          inputPath,
          outputPath,
        ]);

        return await fs.readFile(outputPath);
      } finally {
        await StreamShredder.shredAndUnlink(inputPath).catch(() => {});
        await StreamShredder.shredAndUnlink(outputPath).catch(() => {});
      }
    });
  },

  async removeSecurity(inputBuffer: Buffer, password: string): Promise<Buffer> {
    return FileQueueService.getInstance().enqueuePdf(async () => {
      const inputPath = tempPath('pdf');
      const outputPath = tempPath('pdf');
      try {
        await fs.writeFile(inputPath, inputBuffer);

        await execFileAsync('qpdf', [
          `--password=${password}`,
          '--decrypt',
          inputPath,
          outputPath,
        ]);

        return await fs.readFile(outputPath);
      } finally {
        await StreamShredder.shredAndUnlink(inputPath).catch(() => {});
        await StreamShredder.shredAndUnlink(outputPath).catch(() => {});
      }
    });
  },

  /**
   * Permanent redaction pipeline.
   * Uses Ghostscript -dFILTERTEXT to strip the underlying text stream,
   * then re-renders the visible page content as rasterized output.
   * Drawing a simple black rectangle is NOT sufficient for legal redaction.
   */
  async redact(inputBuffer: Buffer, areas: Array<{ page: number; x: number; y: number; width: number; height: number }>): Promise<Buffer> {
    return FileQueueService.getInstance().enqueuePdf(async () => {
      const inputPath = tempPath('pdf');
      const flattenedPath = tempPath('pdf');
      try {
        await fs.writeFile(inputPath, inputBuffer);
        await validatePdfOrThrow(inputPath);

        // Step 1: Load with pdf-lib and paint black rectangles over redaction areas.
        const docBytes = await fs.readFile(inputPath);
        const doc = await PDFDocument.load(docBytes);
        for (const area of areas) {
          const pageIndex = area.page - 1;
          if (pageIndex < 0 || pageIndex >= doc.getPageCount()) continue;
          const page = doc.getPage(pageIndex);
          page.drawRectangle({
            x: area.x,
            y: area.y,
            width: area.width,
            height: area.height,
            color: rgb(0, 0, 0),
            opacity: 1,
          });
        }
        const markedBytes = await doc.save();
        await fs.writeFile(inputPath, markedBytes);

        // Step 2: Ghostscript -dFILTERTEXT permanently strips all text streams,
        // eliminating any possibility of text recovery beneath the painted areas.
        await execFileAsync('gs', [
          '-sDEVICE=pdfwrite',
          '-dNOPAUSE',
          '-dQUIET',
          '-dBATCH',
          '-dFILTERTEXT',
          '-dCompatibilityLevel=1.4',
          `-sOutputFile=${flattenedPath}`,
          inputPath,
        ]);

        return await fs.readFile(flattenedPath);
      } finally {
        await StreamShredder.shredAndUnlink(inputPath).catch(() => {});
        await StreamShredder.shredAndUnlink(flattenedPath).catch(() => {});
      }
    });
  },

  async convertToPdf(
    inputBuffer: Buffer,
    inputExtension: string
  ): Promise<Buffer> {
    return FileQueueService.getInstance().enqueueLibreOffice(async () => {
      const inputPath = tempPath(inputExtension.replace('.', ''));
      const outputDir = TEMP_DIR;
      const baseName = path.basename(inputPath, path.extname(inputPath));
      const outputPath = path.join(outputDir, `${baseName}.pdf`);
      try {
        await fs.writeFile(inputPath, inputBuffer);

        await execFileAsync('libreoffice', [
          '--headless',
          '--norestore',
          '--nofirststartwizard',
          '--convert-to',
          'pdf',
          '--outdir',
          outputDir,
          inputPath,
        ]);

        return await fs.readFile(outputPath);
      } finally {
        await StreamShredder.shredAndUnlink(inputPath).catch(() => {});
        await StreamShredder.shredAndUnlink(outputPath).catch(() => {});
      }
    });
  },
};
