import * as fs from 'fs/promises';
import { logger } from '../utils/logger';

export interface ValidationResult {
  isValid: boolean;
  reason?: string;
}

export class PdfValidator {
  private static readonly MAX_INSPECT_BYTES = 1_048_576; // 1 MB for header analysis

  /**
   * Analyzes raw binary data to detect structural anomalies, malformed structures,
   * or hidden executable scripts/streams before allowing it into the processing queue.
   */
  public static async validateFile(filePath: string): Promise<ValidationResult> {
    try {
      const buffer = await fs.readFile(filePath, { flag: 'r' });

      const magicNumber = buffer.toString('ascii', 0, 5);
      if (!magicNumber.startsWith('%PDF-')) {
        return { isValid: false, reason: 'INVALID_MAGIC_NUMBER' };
      }

      // Use a limited slice for pattern analysis to avoid allocating huge strings.
      const inspectSlice = buffer.subarray(
        0,
        Math.min(buffer.length, PdfValidator.MAX_INSPECT_BYTES)
      );
      const contentString = inspectSlice.toString('latin1');

      if (contentString.includes('/JS') || contentString.includes('/JavaScript')) {
        logger.warn('SECURITY_ALERT: Embedded JavaScript detected and blocked');
        return { isValid: false, reason: 'EMBEDDED_JAVASCRIPT_NOT_ALLOWED' };
      }

      if (contentString.includes('/AA') || contentString.includes('/OpenAction')) {
        logger.warn('SECURITY_ALERT: Auto-execution sequence detected and blocked');
        return { isValid: false, reason: 'AUTOMATIC_ACTIONS_NOT_ALLOWED' };
      }

      if (contentString.includes('/EmbeddedFile')) {
        logger.warn('SECURITY_ALERT: Embedded file attachment detected and blocked');
        return { isValid: false, reason: 'EMBEDDED_FILE_ATTACHMENTS_NOT_ALLOWED' };
      }

      // Verify EOF marker exists somewhere in the tail of the document.
      const tailBuffer = buffer.subarray(Math.max(0, buffer.length - 2048));
      if (!tailBuffer.toString('ascii').includes('%%EOF')) {
        return { isValid: false, reason: 'TRUNCATED_OR_CORRUPTED_PDF' };
      }

      return { isValid: true };
    } catch (error) {
      logger.error('PDF_VALIDATION_ERROR', {
        error: error instanceof Error ? error.message : String(error),
      });
      return { isValid: false, reason: 'VALIDATION_PROCESS_FAILED' };
    }
  }
}
