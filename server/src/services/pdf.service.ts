import { PDFDocument, rgb, StandardFonts, PageSizes } from 'pdf-lib';
import mammoth from 'mammoth';
import { Document, Packer, Paragraph, TextRun } from 'docx';
import * as pdfjs from 'pdfjs-dist/legacy/build/pdf.js';

interface EditOptions {
  text: string;
  page: number;
  x: number;
  y: number;
  fontSize: number;
  color: string;
}

function hexToRgb(hex: string) {
  const r = parseInt(hex.slice(1, 3), 16) / 255;
  const g = parseInt(hex.slice(3, 5), 16) / 255;
  const b = parseInt(hex.slice(5, 7), 16) / 255;
  return rgb(r, g, b);
}

export class PDFService {
  // ── MERGE ──────────────────────────────────────────────────────────────────
  static async mergePDFs(buffers: Buffer[]): Promise<Uint8Array> {
    const merged = await PDFDocument.create();
    for (const buf of buffers) {
      const doc = await PDFDocument.load(buf);
      const pages = await merged.copyPages(doc, doc.getPageIndices());
      pages.forEach(p => merged.addPage(p));
    }
    return merged.save();
  }

  // ── EDIT ───────────────────────────────────────────────────────────────────
  static async editPDF(buffer: Buffer, opts: EditOptions): Promise<Uint8Array> {
    const doc = await PDFDocument.load(buffer);
    const font = await doc.embedFont(StandardFonts.Helvetica);
    const pages = doc.getPages();
    const targetPage = pages[opts.page] ?? pages[0];
    const { height } = targetPage.getSize();
    targetPage.drawText(opts.text, {
      x: opts.x,
      y: height - opts.y - opts.fontSize,
      size: opts.fontSize,
      font,
      color: hexToRgb(opts.color),
    });
    return doc.save();
  }

  // ── WORD → PDF ─────────────────────────────────────────────────────────────
  static async wordToPDF(buffer: Buffer, filename: string): Promise<Buffer> {
    // Extract text from docx using mammoth
    const result = await mammoth.extractRawText({ buffer });
    const text = result.value;

    const pdfDoc = await PDFDocument.create();
    const font = await pdfDoc.embedFont(StandardFonts.Helvetica);
    const boldFont = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
    const pageWidth = 595.28;
    const pageHeight = 841.89;
    const margin = 60;
    const lineHeight = 16;
    const maxWidth = pageWidth - margin * 2;
    const fontSize = 11;

    const lines = text.split('\n');
    let page = pdfDoc.addPage([pageWidth, pageHeight]);
    let y = pageHeight - margin;

    for (const line of lines) {
      const words = line.split(' ');
      let currentLine = '';
      for (const word of words) {
        const testLine = currentLine ? currentLine + ' ' + word : word;
        const testWidth = font.widthOfTextAtSize(testLine, fontSize);
        if (testWidth > maxWidth && currentLine) {
          if (y < margin + lineHeight) {
            page = pdfDoc.addPage([pageWidth, pageHeight]);
            y = pageHeight - margin;
          }
          page.drawText(currentLine, { x: margin, y, size: fontSize, font, color: rgb(0, 0, 0) });
          y -= lineHeight;
          currentLine = word;
        } else {
          currentLine = testLine;
        }
      }
      if (currentLine) {
        if (y < margin + lineHeight) {
          page = pdfDoc.addPage([pageWidth, pageHeight]);
          y = pageHeight - margin;
        }
        page.drawText(currentLine, { x: margin, y, size: fontSize, font, color: rgb(0, 0, 0) });
        y -= lineHeight;
      }
      y -= 4; // paragraph spacing
    }

    const pdfBytes = await pdfDoc.save();
    return Buffer.from(pdfBytes);
  }

  // ── PDF → WORD ─────────────────────────────────────────────────────────────
  static async pdfToWord(buffer: Buffer): Promise<Buffer> {
    const loadingTask = pdfjs.getDocument({ data: new Uint8Array(buffer) });
    const pdfDocument = await loadingTask.promise;
    const paragraphs: Paragraph[] = [];

    for (let i = 1; i <= pdfDocument.numPages; i++) {
      const page = await pdfDocument.getPage(i);
      const content = await page.getTextContent();
      const pageText = content.items
        .filter((item: any) => 'str' in item)
        .map((item: any) => item.str)
        .join(' ');

      paragraphs.push(
        new Paragraph({
          children: [new TextRun({ text: `--- Page ${i} ---`, bold: true })],
          spacing: { after: 200 },
        }),
        new Paragraph({
          children: [new TextRun({ text: pageText })],
          spacing: { after: 400 },
        })
      );
    }

    const doc = new Document({ sections: [{ properties: {}, children: paragraphs }] });
    const docxBuffer = await Packer.toBuffer(doc);
    return docxBuffer;
  }

  // ── IMAGES → PDF ───────────────────────────────────────────────────────────
  static async imagesToPDF(files: { buffer: Buffer; mimetype: string }[]): Promise<Uint8Array> {
    const pdfDoc = await PDFDocument.create();
    for (const file of files) {
      let image;
      if (file.mimetype === 'image/png') {
        image = await pdfDoc.embedPng(file.buffer);
      } else {
        image = await pdfDoc.embedJpg(file.buffer);
      }
      const { width, height } = image.scale(1);
      const page = pdfDoc.addPage([width, height]);
      page.drawImage(image, { x: 0, y: 0, width, height });
    }
    return pdfDoc.save();
  }
}
