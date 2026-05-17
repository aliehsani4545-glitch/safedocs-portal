import { execFile, spawn } from 'child_process';
import { promisify } from 'util';
import * as fs from 'fs/promises';
import path from 'path';
import { randomUUID } from 'crypto';
import sharp from 'sharp';
import { StreamShredder } from '../security/StreamShredder';
import { logger } from '../utils/logger';

const execFileAsync = promisify(execFile);
const TEMP_DIR = process.env.TEMP_DIR ?? '/app/dist/temp';
const LIBREOFFICE_BIN = process.env.LIBREOFFICE_BIN ?? 'libreoffice';

function tmpPath(ext: string): string {
  return path.join(TEMP_DIR, `${randomUUID()}.${ext}`);
}

async function writeTempFile(buffer: Buffer, ext: string): Promise<string> {
  const p = tmpPath(ext);
  await fs.writeFile(p, buffer);
  return p;
}

const OFFICE_EXT_MAP: Record<string, string> = {
  'application/msword': 'doc',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document': 'docx',
  'application/vnd.ms-excel': 'xls',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': 'xlsx',
  'application/vnd.ms-powerpoint': 'ppt',
  'application/vnd.openxmlformats-officedocument.presentationml.presentation': 'pptx',
  'text/plain': 'txt',
};

export class ConversionService {
  /**
   * Converts Office/text documents to PDF via headless LibreOffice.
   * LibreOffice writes output in the same directory as the input file.
   */
  public static async officeToPdf(
    fileBuffer: Buffer,
    mimeType: string,
  ): Promise<Buffer> {
    const ext = OFFICE_EXT_MAP[mimeType] ?? 'doc';
    const inputPath = await writeTempFile(fileBuffer, ext);
    const outputPath = inputPath.replace(new RegExp(`\.${ext}$`), '.pdf');

    try {
      await new Promise<void>((resolve, reject) => {
        const proc = spawn(
          LIBREOFFICE_BIN,
          [
            '--headless',
            '--norestore',
            '--nofirststartwizard',
            '--convert-to',
            'pdf',
            '--outdir',
            TEMP_DIR,
            inputPath,
          ],
          {
            env: {
              ...process.env,
              HOME: TEMP_DIR,
              TMPDIR: TEMP_DIR,
            },
            timeout: 90000,
          },
        );

        proc.on('close', (code) => {
          if (code === 0) resolve();
          else reject(new Error(`LibreOffice exited with code ${code}`));
        });

        proc.on('error', reject);
      });

      return await fs.readFile(outputPath);
    } finally {
      await StreamShredder.shredAndUnlink(inputPath).catch(() => {});
      await StreamShredder.shredAndUnlink(outputPath).catch(() => {});
    }
  }

  public static async imageToPdf(
    imageBuffer: Buffer,
    mimeType: string,
  ): Promise<Buffer> {
    // Convert image to PNG for consistent embedding, then wrap in PDF via GS
    const pngBuffer = await sharp(imageBuffer).png().toBuffer();
    const pngPath = await writeTempFile(pngBuffer, 'png');
    const pdfPath = tmpPath('pdf');

    try {
      await execFileAsync('gs', [
        '-sDEVICE=pdfwrite',
        '-dNOPAUSE',
        '-dBATCH',
        '-dQUIET',
        '-dFIXEDMEDIA',
        '-dPDFFitPage',
        '-sPAPERSIZE=a4',
        `-sOutputFile=${pdfPath}`,
        pngPath,
      ]);
      return await fs.readFile(pdfPath);
    } finally {
      await StreamShredder.shredAndUnlink(pngPath).catch(() => {});
      await StreamShredder.shredAndUnlink(pdfPath).catch(() => {});
    }
  }

  public static async pdfToImages(
    pdfBuffer: Buffer,
    format: 'png' | 'jpg',
    dpi: number = 150,
  ): Promise<Buffer[]> {
    const inputPath = await writeTempFile(pdfBuffer, 'pdf');
    const outputDir = path.join(TEMP_DIR, randomUUID());
    await fs.mkdir(outputDir, { recursive: true });
    const device = format === 'jpg' ? 'jpeg' : 'png16m';
    const ext = format === 'jpg' ? 'jpg' : 'png';

    try {
      await execFileAsync('gs', [
        `-sDEVICE=${device}`,
        `-r${dpi}`,
        '-dNOPAUSE',
        '-dQUIET',
        '-dBATCH',
        `-sOutputFile=${path.join(outputDir, `page-%03d.${ext}`)}`,
        inputPath,
      ]);

      const files = (await fs.readdir(outputDir)).filter((f) => f.endsWith(`.${ext}`)).sort();
      const buffers: Buffer[] = [];
      for (const f of files) {
        const raw = await fs.readFile(path.join(outputDir, f));
        // Run through sharp to normalize and strip EXIF metadata
        const clean = format === 'jpg'
          ? await sharp(raw).jpeg({ quality: 90 }).toBuffer()
          : await sharp(raw).png({ compressionLevel: 6 }).toBuffer();
        buffers.push(clean);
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

  public static async convertImageFormat(
    imageBuffer: Buffer,
    targetFormat: 'png' | 'jpg' | 'webp',
  ): Promise<Buffer> {
    const sharpInstance = sharp(imageBuffer);
    switch (targetFormat) {
      case 'jpg':
        return sharpInstance.jpeg({ quality: 92, progressive: true }).toBuffer();
      case 'webp':
        return sharpInstance.webp({ quality: 90 }).toBuffer();
      default:
        return sharpInstance.png({ compressionLevel: 6 }).toBuffer();
    }
  }
}
