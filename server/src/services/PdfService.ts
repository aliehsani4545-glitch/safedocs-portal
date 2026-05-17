import * as fs from 'fs/promises';
import * as path from 'path';
import { execFile } from 'child_process';
import { promisify } from 'util';
import { PDFDocument, degrees, rgb, StandardFonts, type PDFPage } from 'pdf-lib';
import { v4 as uuidv4 } from 'uuid';
import { StreamShredder } from '../security/StreamShredder';
import { PdfValidator } from '../security/PdfValidator';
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

// ─────────────────────────────────────────────────────────────────────────────

export interface MergeOptions {
    filePaths: string[];
    pageOrder?: number[][];
}

export interface SplitOptions {
    filePath: string;
    ranges: Array<{ from: number; to: number }>;
}

export type CompressionProfile = 'screen' | 'ebook' | 'printer';

export interface CompressOptions {
    filePath: string;
    profile: CompressionProfile;
}

export interface RotateOptions {
    filePath: string;
    rotations: Array<{ pageIndex: number; degrees: 0 | 90 | 180 | 270 }>;
}

export interface PageOperationOptions {
    filePath: string;
    keepPages: number[];
}

export interface WatermarkOptions {
    filePath: string;
    text: string;
    fontSize?: number;
    opacity?: number;
    rotation?: number;
}

export interface PageNumberOptions {
    filePath: string;
    position: 'bottom-center' | 'bottom-right' | 'bottom-left';
    startNumber?: number;
    fontSize?: number;
}

export interface PasswordOptions {
    filePath: string;
    userPassword?: string;
    ownerPassword: string;
}

export interface UnlockOptions {
    filePath: string;
    password: string;
}

export interface SignatureOptions {
    filePath: string;
    signatureDataUrl: string;
    pageIndex: number;
    x: number;
    y: number;
    width: number;
    height: number;
}

export interface RedactOptions {
    filePath: string;
    flattenImages?: boolean;
}

// ─────────────────────────────────────────────────────────────────────────────

export class PdfService {

    public static async merge(options: MergeOptions): Promise<Buffer> {
        const { filePaths, pageOrder } = options;
        for (const fp of filePaths) assertTmpfs(fp);

        const merged = await PDFDocument.create();

        for (let docIdx = 0; docIdx < filePaths.length; docIdx++) {
            const fp = filePaths[docIdx]!;
            const validation = await PdfValidator.validateFile(fp);
            if (!validation.isValid) {
                throw Object.assign(new Error(`INVALID_PDF: ${validation.reason}`), { statusCode: 422 });
            }

            const bytes = await fs.readFile(fp);
            const srcDoc = await PDFDocument.load(bytes);
            const totalPages = srcDoc.getPageCount();

            const indices =
                pageOrder?.[docIdx] ??
                Array.from({ length: totalPages }, (_, i) => i);

            const validIndices = indices.filter(i => i >= 0 && i < totalPages);
            const copiedPages = await merged.copyPagesFrom(srcDoc, validIndices);
            copiedPages.forEach(p => merged.addPage(p));
        }

        return Buffer.from(await merged.save());
    }

    public static async split(options: SplitOptions): Promise<Buffer[]> {
        assertTmpfs(options.filePath);
        const validation = await PdfValidator.validateFile(options.filePath);
        if (!validation.isValid) {
            throw Object.assign(new Error(`INVALID_PDF: ${validation.reason}`), { statusCode: 422 });
        }

        const bytes = await fs.readFile(options.filePath);
        const srcDoc = await PDFDocument.load(bytes);
        const totalPages = srcDoc.getPageCount();
        const results: Buffer[] = [];

        for (const range of options.ranges) {
            const from = Math.max(0, range.from - 1);
            const to = Math.min(totalPages - 1, range.to - 1);
            if (from > to) continue;

            const chunk = await PDFDocument.create();
            const indices = Array.from({ length: to - from + 1 }, (_, i) => from + i);
            const pages = await chunk.copyPagesFrom(srcDoc, indices);
            pages.forEach(p => chunk.addPage(p));
            results.push(Buffer.from(await chunk.save()));
        }

        return results;
    }

    public static async compress(options: CompressOptions): Promise<Buffer> {
        assertTmpfs(options.filePath);
        const validation = await PdfValidator.validateFile(options.filePath);
        if (!validation.isValid) {
            throw Object.assign(new Error(`INVALID_PDF: ${validation.reason}`), { statusCode: 422 });
        }

        const outputPath = tmpPath();
        assertTmpfs(outputPath);

        const profileArgs: Record<CompressionProfile, string> = {
            screen:  '/screen',
            ebook:   '/ebook',
            printer: '/printer',
        };

        try {
            await execFileAsync('gs', [
                '-sDEVICE=pdfwrite',
                '-dCompatibilityLevel=1.7',
                `-dPDFSETTINGS=${profileArgs[options.profile]}`,
                '-dNOPAUSE',
                '-dQUIET',
                '-dBATCH',
                '-dSAFER',
                '-dNoOutputFonts=false',
                `-sOutputFile=${outputPath}`,
                options.filePath,
            ]);

            const result = await fs.readFile(outputPath);
            return result;
        } finally {
            await StreamShredder.shredAndUnlink(outputPath).catch(() => undefined);
        }
    }

    public static async rotate(options: RotateOptions): Promise<Buffer> {
        assertTmpfs(options.filePath);
        const validation = await PdfValidator.validateFile(options.filePath);
        if (!validation.isValid) {
            throw Object.assign(new Error(`INVALID_PDF: ${validation.reason}`), { statusCode: 422 });
        }

        const bytes = await fs.readFile(options.filePath);
        const doc = await PDFDocument.load(bytes);
        const pages = doc.getPages();

        for (const { pageIndex, degrees: deg } of options.rotations) {
            if (pageIndex < 0 || pageIndex >= pages.length) continue;
            const page = pages[pageIndex] as PDFPage;
            const current = page.getRotation().angle;
            page.setRotation(degrees((current + deg) % 360));
        }

        return Buffer.from(await doc.save());
    }

    public static async deleteAndReorderPages(options: PageOperationOptions): Promise<Buffer> {
        assertTmpfs(options.filePath);
        const validation = await PdfValidator.validateFile(options.filePath);
        if (!validation.isValid) {
            throw Object.assign(new Error(`INVALID_PDF: ${validation.reason}`), { statusCode: 422 });
        }

        const bytes = await fs.readFile(options.filePath);
        const srcDoc = await PDFDocument.load(bytes);
        const totalPages = srcDoc.getPageCount();

        const validIndices = options.keepPages.filter(i => i >= 0 && i < totalPages);
        const result = await PDFDocument.create();
        const copied = await result.copyPagesFrom(srcDoc, validIndices);
        copied.forEach(p => result.addPage(p));

        return Buffer.from(await result.save());
    }

    public static async addWatermark(options: WatermarkOptions): Promise<Buffer> {
        assertTmpfs(options.filePath);
        const validation = await PdfValidator.validateFile(options.filePath);
        if (!validation.isValid) {
            throw Object.assign(new Error(`INVALID_PDF: ${validation.reason}`), { statusCode: 422 });
        }

        const bytes = await fs.readFile(options.filePath);
        const doc = await PDFDocument.load(bytes);
        const font = await doc.embedFont(StandardFonts.HelveticaBold);
        const pages = doc.getPages();

        const fontSize = options.fontSize ?? 48;
        const opacity = options.opacity ?? 0.15;
        const rotationAngle = options.rotation ?? 45;

        for (const page of pages) {
            const { width, height } = page.getSize();
            const textWidth = font.widthOfTextAtSize(options.text, fontSize);
            page.drawText(options.text, {
                x: (width - textWidth) / 2,
                y: height / 2,
                size: fontSize,
                font,
                color: rgb(0.5, 0.5, 0.5),
                opacity,
                rotate: degrees(rotationAngle),
            });
        }

        return Buffer.from(await doc.save());
    }

    public static async addPageNumbers(options: PageNumberOptions): Promise<Buffer> {
        assertTmpfs(options.filePath);
        const validation = await PdfValidator.validateFile(options.filePath);
        if (!validation.isValid) {
            throw Object.assign(new Error(`INVALID_PDF: ${validation.reason}`), { statusCode: 422 });
        }

        const bytes = await fs.readFile(options.filePath);
        const doc = await PDFDocument.load(bytes);
        const font = await doc.embedFont(StandardFonts.Helvetica);
        const pages = doc.getPages();
        const fontSize = options.fontSize ?? 10;
        const start = options.startNumber ?? 1;

        for (let i = 0; i < pages.length; i++) {
            const page = pages[i] as PDFPage;
            const { width } = page.getSize();
            const label = String(start + i);
            const textWidth = font.widthOfTextAtSize(label, fontSize);

            let x: number;
            const y = 24;

            switch (options.position) {
                case 'bottom-left':   x = 36; break;
                case 'bottom-right':  x = width - 36 - textWidth; break;
                case 'bottom-center': x = (width - textWidth) / 2; break;
            }

            page.drawText(label, { x, y, size: fontSize, font, color: rgb(0.2, 0.2, 0.2) });
        }

        return Buffer.from(await doc.save());
    }

    public static async passwordProtect(options: PasswordOptions): Promise<Buffer> {
        assertTmpfs(options.filePath);
        const validation = await PdfValidator.validateFile(options.filePath);
        if (!validation.isValid) {
            throw Object.assign(new Error(`INVALID_PDF: ${validation.reason}`), { statusCode: 422 });
        }

        const outputPath = tmpPath();
        assertTmpfs(outputPath);

        const args = [
            '--encrypt',
            options.userPassword ?? '',
            options.ownerPassword,
            '256',
            '--',
            options.filePath,
            outputPath,
        ];

        try {
            await execFileAsync('qpdf', args);
            return await fs.readFile(outputPath);
        } finally {
            await StreamShredder.shredAndUnlink(outputPath).catch(() => undefined);
        }
    }

    public static async unlockPassword(options: UnlockOptions): Promise<Buffer> {
        assertTmpfs(options.filePath);
        const outputPath = tmpPath();
        assertTmpfs(outputPath);

        try {
            await execFileAsync('qpdf', [
                `--password=${options.password}`,
                '--decrypt',
                '--',
                options.filePath,
                outputPath,
            ]);
            return await fs.readFile(outputPath);
        } finally {
            await StreamShredder.shredAndUnlink(outputPath).catch(() => undefined);
        }
    }

    /**
     * Permanent redaction via Ghostscript text-layer stripping.
     * Drawing black boxes over text is NOT sufficient; this pipeline
     * filters all text streams out of the PDF object graph entirely.
     */
    public static async permanentRedact(options: RedactOptions): Promise<Buffer> {
        assertTmpfs(options.filePath);
        const validation = await PdfValidator.validateFile(options.filePath);
        if (!validation.isValid) {
            throw Object.assign(new Error(`INVALID_PDF: ${validation.reason}`), { statusCode: 422 });
        }

        const outputPath = tmpPath();
        assertTmpfs(outputPath);

        const gsArgs = [
            '-sDEVICE=pdfwrite',
            '-dCompatibilityLevel=1.7',
            '-dNOPAUSE',
            '-dQUIET',
            '-dBATCH',
            '-dSAFER',
            '-dFILTERTEXT',
        ];

        if (options.flattenImages === true) {
            gsArgs.push('-dFILTERIMAGE');
        }

        gsArgs.push(`-sOutputFile=${outputPath}`, options.filePath);

        try {
            await execFileAsync('gs', gsArgs);
            return await fs.readFile(outputPath);
        } finally {
            await StreamShredder.shredAndUnlink(outputPath).catch(() => undefined);
        }
    }

    public static async signPdf(options: SignatureOptions): Promise<Buffer> {
        assertTmpfs(options.filePath);
        const validation = await PdfValidator.validateFile(options.filePath);
        if (!validation.isValid) {
            throw Object.assign(new Error(`INVALID_PDF: ${validation.reason}`), { statusCode: 422 });
        }

        const base64Data = options.signatureDataUrl.replace(/^data:image\/\w+;base64,/, '');
        const pngBytes = Buffer.from(base64Data, 'base64');

        const bytes = await fs.readFile(options.filePath);
        const doc = await PDFDocument.load(bytes);
        const pages = doc.getPages();

        if (options.pageIndex < 0 || options.pageIndex >= pages.length) {
            throw Object.assign(new Error('Ogiltig sida angiven för signaturplacering.'), { statusCode: 400 });
        }

        const page = pages[options.pageIndex] as PDFPage;
        const image = await doc.embedPng(pngBytes);
        page.drawImage(image, {
            x: options.x,
            y: options.y,
            width: options.width,
            height: options.height,
        });

        return Buffer.from(await doc.save());
    }
}
