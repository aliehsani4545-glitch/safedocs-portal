import * as fs from 'fs/promises';
import { logger } from '../utils/logger';
import { resolveInTempDir } from './tempPath';

interface ValidationResult {
  isValid: boolean;
  reason?: string;
}

export class PdfValidator {
  public static async validateFile(filePath: string): Promise<ValidationResult> {
    try {
      const buffer = await fs.readFile(resolveInTempDir(filePath), { flag: 'r' });
      const magicNumber = buffer.toString('ascii', 0, 5);
      if (!magicNumber.startsWith('%PDF-')) {
        return { isValid: false, reason: 'INVALID_MAGIC_NUMBER' };
      }

      const contentString = buffer.toString('ascii');

      if (contentString.includes('/JS') || contentString.includes('/JavaScript')) {
        logger.warn('SECURITY_ALERT: Embedded JavaScript detected and blocked');
        return { isValid: false, reason: 'EMBEDDED_JAVASCRIPT_NOT_ALLOWED' };
      }

      if (contentString.includes('/AA') || contentString.includes('/OpenAction')) {
        logger.warn('SECURITY_ALERT: Auto-execution sequence detected and blocked');
        return { isValid: false, reason: 'AUTOMATIC_ACTIONS_NOT_ALLOWED' };
      }

      if (!contentString.includes('%%EOF')) {
        return { isValid: false, reason: 'TRUNCATED_OR_CORRUPTED_PDF' };
      }

      const fileSizeMb = buffer.length / (1024 * 1024);
      if (fileSizeMb > 200) {
        return { isValid: false, reason: 'FILE_EXCEEDS_SIZE_LIMIT' };
      }

      return { isValid: true };
    } catch (error) {
      return { isValid: false, reason: 'VALIDATION_PROCESS_FAILED' };
    }
  }
}
