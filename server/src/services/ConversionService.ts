import * as fs from 'fs/promises';
import * as path from 'path';
import { execFile } from 'child_process';
import { promisify } from 'util';
import * as sharp from 'sharp';
import { PDFDocument } from 'pdf-lib';
import { v4 as uuidv4 } from 'uuid';
import { StreamShredder } from '../security/StreamShredder';
import { assertSafePath } from '../middleware/validationLayer';
import { logger } from '../utils/logger';

const execFileAsync = promisify(execFile);
const TMPFS = process.env['TMPFS_MOUNT_PATH'] ?? '/app/dist/temp';

function tmpPath(ext = 'pdf'): string {
    return path.join(TMPFS, `${uuidv4()}.${ext}`);
}

function assertTmpfs(p: string): void {
    assertSafePath(p, TMPFS);
}

const LIBREOFFICE_SUPPORTED = new Set([
    '.doc', '.docx', '.xls', '.xlsx', '.ppt', '.pptx', '.txt',
]);

export type ImageToPdfLayout = 'portrait' | 'landscape' | 'auto';

export interface ConversionResult {
    buffer: Buffer;
    mimeType: string;
    suggestedExtension: string;
}

export class ConversionService {

    /**
     * Converts Office documents and text files to PDF via headless LibreOffice.
     * LibreOffice writes its output to the same directory as the input file.
     */
    public static async officeToPdf(inputPath: string): Promise<ConversionResult> {
        assertTmpfs(inputPath);
        const ext = path.extname(inputPath).toLowerCase();

        if (!LIBREOFFICE_SUPPORTED.has(ext)) {
            throw Object.assign(
                new Error(`Filformat '${ext}' stöds ej för konvertering.`),
                { statusCode: 415 },
            );
        }

        const outDir = TMPFS;
        const baseName = path.basename(inputPath, ext);
        const expectedOutput = path.join(outDir, `${baseName}.pdf`);
        assertTmpfs(expectedOutput);

        try {
            await execFileAsync('libreoffice', [
                '--headless',
                '--norestore',
                '--nofirststartwizard',
                '--convert-to', 'pdf',
                '--outdir', outDir,
                inputPath,
            ]);

            const buffer = await fs.readFile(expectedOutput);
            return { buffer, mimeType: 'application/pdf', suggestedExtension: 'pdf' };
        } finally {
            await StreamShredder.shredAndUnlink(expectedOutput).catch(() => undefined);
        }
    }

    public static async imageToPdf(
        imagePaths: string[],
        layout: ImageToPdfLayout = 'auto',
    ): Promise<ConversionResult> {
        for (const p of imagePaths) assertTmpfs(p);

        const doc = await PDFDocument.create();

        for (const imgPath of imagePaths) {
            const ext = path.extname(imgPath).toLowerCase();
            const imgBytes = await fs.readFile(imgPath);

            let embeddedImage;
            if (ext === '.png') {
                embeddedImage = await doc.embedPng(imgBytes);
            } else {
                // Convert to PNG-compatible via sharp for maximum compatibility
                const pngBuffer = await (sharp as unknown as typeof import('sharp'))(imgBytes)
                    .png()
                    .toBuffer();
                embeddedImage = await doc.embedPng(pngBuffer);
            }

            const { width: imgW, height: imgH } = embeddedImage;
            let pageW = imgW;
            let pageH = imgH;

            if (layout === 'portrait' && imgW > imgH) {
                pageW = imgH;
                pageH = imgW;
            } else if (layout === 'landscape' && imgH > imgW) {
                pageW = imgH;
                pageH = imgW;
            }

            const page = doc.addPage([pageW, pageH]);
            page.drawImage(embeddedImage, { x: 0, y: 0, width: pageW, height: pageH });
        }

        const buffer = Buffer.from(await doc.save());
        return { buffer, mimeType: 'application/pdf', suggestedExtension: 'pdf' };
    }

    public static async pdfToImages(
        pdfPath: string,
        format: 'png' | 'jpg',
        dpi = 150,
    ): Promise<ConversionResult[]> {
        assertTmpfs(pdfPath);

        // Use Ghostscript to render each page as a raster image
        const prefix = uuidv4();
        const gsFormat = format === 'png' ? 'png16m' : 'jpeg';
        const outputPattern = path.join(TMPFS, `${prefix}-%04d.${format}`);
        assertTmpfs(path.join(TMPFS, `${prefix}-0001.${format}`));

        const resolution = Math.max(72, Math.min(dpi, 300)).toString();

        try {
            await execFileAsync('gs', [
                `-sDEVICE=${gsFormat}`,
                `-r${resolution}`,
                '-dNOPAUSE',
                '-dBATCH',
                '-dQUIET',
                '-dSAFER',
                `-sOutputFile=${outputPattern}`,
                pdfPath,
            ]);

            const allEntries = await fs.readdir(TMPFS);
            const renderedFiles = allEntries
                .filter(e => e.startsWith(prefix))
                .sort()
                .map(e => path.join(TMPFS, e));

            const results: ConversionResult[] = [];
            for (const imgPath of renderedFiles) {
                assertTmpfs(imgPath);
                const buffer = await fs.readFile(imgPath);
                results.push({
                    buffer,
                    mimeType: format === 'png' ? 'image/png' : 'image/jpeg',
                    suggestedExtension: format,
                });
                await StreamShredder.shredAndUnlink(imgPath).catch(() => undefined);
            }

            return results;
        } catch (error: unknown) {
            logger.error('PDF_TO_IMAGES_FAILED', {
                error: error instanceof Error ? error.message : String(error),
            });
            throw Object.assign(
                new Error('Konvertering av PDF till bilder misslyckades.'),
                { statusCode: 500 },
            );
        }
    }
}
