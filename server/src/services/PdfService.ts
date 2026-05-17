import { PDFDocument, degrees, rgb, StandardFonts, PDFPage } from 'pdf-lib';
import * as fs from 'fs/promises';
import { execFile } from 'child_process';
import { promisify } from 'util';
import path from 'path';
import { randomUUID } from 'crypto';
import { PdfValidator } from '../security/PdfValidator';
import { StreamShredder } from '../security/StreamShredder';
import { logger } from '../utils/logger';

const execFileAsync = promisify(execFile);
const TEMP_DIR = process.env.TEMP_DIR ?? '/app/dist/temp';

function tmpPath(ext: string = 'pdf'): string {
  return path.join(TEMP_DIR, `${randomUUID()}.${ext}`);
}

async function writeTempFile(buffer: Buffer, ext: string = 'pdf'): Promise<string> {
  const filePath = tmpPath(ext);
  await fs.writeFile(filePath, buffer);
  return filePath;
}

export class PdfService {
  public static async merge(pdfBuffers: Buffer[]): Promise<Buffer> {
    const merged = await PDFDocument.create();
    for (const buf of pdfBuffers) {
      const doc = await PDFDocument.load(buf, { ignoreEncryption: false });
      const pages = await merged.copyPages(doc, doc.getPageIndices());
      pages.forEach((p) => merged.addPage(p));
    }
    const bytes = await merged.save();
    return Buffer.from(bytes);
  }

  public static async split(
    pdfBuffer: Buffer,
    ranges: { start: number; end: number }[],
  ): Promise<Buffer[]> {
    const src = await PDFDocument.load(pdfBuffer);
    const results: Buffer[] = [];
    for (const range of ranges) {
      const chunk = await PDFDocument.create();
      const indices: number[] = [];
      for (let i = range.start - 1; i < range.end; i++) {
        if (i >= 0 && i < src.getPageCount()) indices.push(i);
      }
      const pages = await chunk.copyPages(src, indices);
      pages.forEach((p) => chunk.addPage(p));
      const bytes = await chunk.save();
      results.push(Buffer.from(bytes));
    }
    return results;
  }

  public static async compress(
    pdfBuffer: Buffer,
    profile: 'screen' | 'ebook' | 'printer',
  ): Promise<Buffer> {
    const inputPath = await writeTempFile(pdfBuffer);
    const outputPath = tmpPath();
    try {
      await execFileAsync('gs', [
        '-sDEVICE=pdfwrite',
        '-dCompatibilityLevel=1.5',
        `-dPDFSETTINGS=/${profile}`,
        '-dNOPAUSE',
        '-dQUIET',
        '-dBATCH',
        `-sOutputFile=${outputPath}`,
        inputPath,
      ]);
      const result = await fs.readFile(outputPath);
      return result;
    } finally {
      await StreamShredder.shredAndUnlink(inputPath).catch(() => {});
      await StreamShredder.shredAndUnlink(outputPath).catch(() => {});
    }
  }

  public static async rotate(
    pdfBuffer: Buffer,
    pageIndices: number[] | 'all',
    angle: 90 | 180 | 270,
  ): Promise<Buffer> {
    const doc = await PDFDocument.load(pdfBuffer);
    const targets: number[] =
      pageIndices === 'all'
        ? doc.getPageIndices()
        : (pageIndices as number[]);
    for (const idx of targets) {
      if (idx >= 0 && idx < doc.getPageCount()) {
        const page = doc.getPage(idx);
        page.setRotation(degrees((page.getRotation().angle + angle) % 360));
      }
    }
    const bytes = await doc.save();
    return Buffer.from(bytes);
  }

  public static async deletePages(
    pdfBuffer: Buffer,
    pageIndices: number[],
  ): Promise<Buffer> {
    const src = await PDFDocument.load(pdfBuffer);
    const deleteSet = new Set(pageIndices);
    const keepIndices = src
      .getPageIndices()
      .filter((i) => !deleteSet.has(i));
    const dst = await PDFDocument.create();
    const pages = await dst.copyPages(src, keepIndices);
    pages.forEach((p) => dst.addPage(p));
    const bytes = await dst.save();
    return Buffer.from(bytes);
  }

  public static async reorderPages(
    pdfBuffer: Buffer,
    newOrder: number[],
  ): Promise<Buffer> {
    const src = await PDFDocument.load(pdfBuffer);
    const dst = await PDFDocument.create();
    const pages = await dst.copyPages(src, newOrder);
    pages.forEach((p) => dst.addPage(p));
    const bytes = await dst.save();
    return Buffer.from(bytes);
  }

  public static async addWatermark(
    pdfBuffer: Buffer,
    text: string,
    opacity: number = 0.15,
  ): Promise<Buffer> {
    const doc = await PDFDocument.load(pdfBuffer);
    const font = await doc.embedFont(StandardFonts.HelveticaBold);
    const pages = doc.getPages();
    for (const page of pages) {
      const { width, height } = page.getSize();
      const fontSize = Math.min(width, height) * 0.08;
      const textWidth = font.widthOfTextAtSize(text, fontSize);
      page.drawText(text, {
        x: (width - textWidth) / 2,
        y: height / 2,
        size: fontSize,
        font,
        color: rgb(0.5, 0.5, 0.5),
        opacity,
        rotate: degrees(45),
      });
    }
    const bytes = await doc.save();
    return Buffer.from(bytes);
  }

  public static async addPageNumbers(
    pdfBuffer: Buffer,
    startFrom: number = 1,
    position: 'bottom-center' | 'bottom-right' | 'top-center' = 'bottom-center',
  ): Promise<Buffer> {
    const doc = await PDFDocument.load(pdfBuffer);
    const font = await doc.embedFont(StandardFonts.Helvetica);
    const pages = doc.getPages();
    pages.forEach((page, idx) => {
      const { width, height } = page.getSize();
      const pageNum = String(startFrom + idx);
      const fontSize = 10;
      const textWidth = font.widthOfTextAtSize(pageNum, fontSize);
      let x: number;
      let y: number;
      switch (position) {
        case 'bottom-right':
          x = width - 40;
          y = 20;
          break;
        case 'top-center':
          x = (width - textWidth) / 2;
          y = height - 20;
          break;
        default:
          x = (width - textWidth) / 2;
          y = 20;
      }
      page.drawText(pageNum, { x, y, size: fontSize, font, color: rgb(0.2, 0.2, 0.2) });
    });
    const bytes = await doc.save();
    return Buffer.from(bytes);
  }

  public static async passwordProtect(
    pdfBuffer: Buffer,
    userPassword: string,
    ownerPassword: string,
  ): Promise<Buffer> {
    const inputPath = await writeTempFile(pdfBuffer);
    const outputPath = tmpPath();
    try {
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
  }

  public static async unlock(
    pdfBuffer: Buffer,
    password: string,
  ): Promise<Buffer> {
    const inputPath = await writeTempFile(pdfBuffer);
    const outputPath = tmpPath();
    try {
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
  }

  public static async redact(pdfBuffer: Buffer): Promise<Buffer> {
    const inputPath = await writeTempFile(pdfBuffer);
    const outputPath = tmpPath();
    try {
      // Ghostscript flattening: strips all text vector streams permanently
      await execFileAsync('gs', [
        '-sDEVICE=pdfwrite',
        '-dCompatibilityLevel=1.5',
        '-dFILTERTEXT',
        '-dFILTERVECTOR',
        '-dNOPAUSE',
        '-dQUIET',
        '-dBATCH',
        `-sOutputFile=${outputPath}`,
        inputPath,
      ]);
      return await fs.readFile(outputPath);
    } finally {
      await StreamShredder.shredAndUnlink(inputPath).catch(() => {});
      await StreamShredder.shredAndUnlink(outputPath).catch(() => {});
    }
  }

  public static async signPdf(
    pdfBuffer: Buffer,
    signatureImageBuffer: Buffer,
    pageIndex: number,
    x: number,
    y: number,
    width: number,
    height: number,
  ): Promise<Buffer> {
    const doc = await PDFDocument.load(pdfBuffer);
    const embeddedImage = await doc.embedPng(signatureImageBuffer);
    const page = doc.getPage(pageIndex);
    page.drawImage(embeddedImage, { x, y, width, height });
    const bytes = await doc.save();
    return Buffer.from(bytes);
  }

  public static async extractImages(
    pdfBuffer: Buffer,
  ): Promise<Buffer[]> {
    const inputPath = await writeTempFile(pdfBuffer);
    const outputDir = path.join(TEMP_DIR, randomUUID());
    await fs.mkdir(outputDir, { recursive: true });
    try {
      await execFileAsync('gs', [
        '-sDEVICE=png16m',
        '-dTextAlphaBits=4',
        '-dGraphicsAlphaBits=4',
        '-r150',
        '-dNOPAUSE',
        '-dQUIET',
        '-dBATCH',
        `-sOutputFile=${path.join(outputDir, 'page-%03d.png')}`,
        inputPath,
      ]);
      const files = (await fs.readdir(outputDir)).sort();
      const buffers: Buffer[] = [];
      for (const f of files) {
        buffers.push(await fs.readFile(path.join(outputDir, f)));
      }
      return buffers;
    } finally {
      await StreamShredder.shredAndUnlink(inputPath).catch(() => {});
      const remaining = await fs.readdir(outputDir).catch(() => [] as string[]);
      for (const f of remaining) {
        await StreamShredder.shredAndUnlink(path.join(outputDir, f)).catch(() => {});
      }
      await fs.rmdir(outputDir).catch(() => {});
    }
  }

  public static async getPageCount(pdfBuffer: Buffer): Promise<number> {
    const doc = await PDFDocument.load(pdfBuffer);
    return doc.getPageCount();
  }
}
